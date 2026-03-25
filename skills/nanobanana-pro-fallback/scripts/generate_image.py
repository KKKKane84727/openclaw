#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = [
#     "google-genai>=1.0.0",
#     "pillow>=10.0.0",
# ]
# ///
"""
Generate images using Gemini Image API with automatic model fallback.

Usage:
    uv run generate_image.py --prompt "your image description" --filename "output.png" [--resolution 1K|2K|4K] [--api-key KEY]

Multi-image editing (up to 14 images):
    uv run generate_image.py --prompt "combine these images" --filename "output.png" -i img1.png -i img2.png -i img3.png

Fork of OpenClaw's nano-banana-pro with auto model fallback.
"""

import argparse
import json
import os
import sys
from pathlib import Path

SUPPORTED_ASPECT_RATIOS = [
    "1:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "21:9",
]

# Fallback model chain (configurable via NANOBANANA_FALLBACK_MODELS env var, comma-separated)
# Updated 2026-03: Added Nano Banana 2 (gemini-3.1-flash-image-preview) as primary
DEFAULT_FALLBACK_MODELS = [
    "gemini-3.1-flash-image-preview",   # Nano Banana 2 (latest, official name)
    "gemini-2.5-flash-image",           # Nano Banana (fallback)
    "gemini-2.5-pro",                   # Gemini 2.5 Pro (fallback)
]


def _resolve_secret_ref(val: str) -> str:
    """Resolve ${ENV_VAR} references from environment."""
    if val.startswith("${") and val.endswith("}"):
        return os.environ.get(val[2:-1], "")
    return val


def load_openclaw_gemini_api_key() -> str | None:
    """Load a Gemini/Google API key from OpenClaw config when env vars are absent."""
    config_paths = [
        Path.home() / "coding/.openclaw/openclaw.json",
        Path.home() / ".openclaw/openclaw.json",
    ]

    for config_path in config_paths:
        if not config_path.exists():
            continue
        try:
            data = json.loads(config_path.read_text())
        except Exception:
            continue

        # Priority 1: skill-specific env config
        skill_key = (
            data.get("skills", {})
            .get("entries", {})
            .get("nanobanana-pro-fallback", {})
            .get("env", {})
            .get("GEMINI_API_KEY", "")
        )
        if skill_key:
            resolved = _resolve_secret_ref(skill_key.strip())
            if resolved:
                return resolved

        # Priority 2: recursive search in config
        found_key = _find_gemini_api_key(data)
        if found_key:
            return found_key

    return None



def _find_gemini_api_key(node: object, in_gemini_context: bool = False) -> str | None:
    if isinstance(node, dict):
        provider = str(node.get("provider", "")).lower()
        mode = str(node.get("mode", "")).lower()
        current_context = in_gemini_context or provider in {"gemini", "google", "google-vertex"} or "gemini" in mode or "google" in mode

        api_key = node.get("apiKey")
        if isinstance(api_key, str) and api_key.strip() and current_context:
            val = _resolve_secret_ref(api_key.strip())
            if val:
                return val

        for key, value in node.items():
            next_context = current_context or key.lower() in {"gemini", "google", "google:default", "google-vertex", "google-vertex:default"}
            found = _find_gemini_api_key(value, next_context)
            if found:
                return found

    elif isinstance(node, list):
        for item in node:
            found = _find_gemini_api_key(item, in_gemini_context)
            if found:
                return found

    return None



def get_api_key(provided_key: str | None) -> str | None:
    """Get API key from argument, OpenClaw config, or environment."""
    if provided_key:
        return provided_key
    # Config takes priority over env vars (env may contain stale keys from gateway)
    return load_openclaw_gemini_api_key() or os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")


def get_fallback_models() -> list[str]:
    """Get model fallback chain from env or defaults."""
    env = os.getenv("NANOBANANA_FALLBACK_MODELS")
    if env:
        return [m.strip() for m in env.split(",") if m.strip()]
    return DEFAULT_FALLBACK_MODELS.copy()


def main():
    parser = argparse.ArgumentParser(
        description="Generate images using Gemini with auto model fallback"
    )
    parser.add_argument(
        "--prompt", "-p",
        required=True,
        help="Image description/prompt"
    )
    parser.add_argument(
        "--filename", "-f",
        required=True,
        help="Output filename (e.g., sunset-mountains.png)"
    )
    parser.add_argument(
        "--input-image", "-i",
        action="append",
        dest="input_images",
        metavar="IMAGE",
        help="Input image path(s) for editing/composition. Can be specified multiple times (up to 14 images)."
    )
    parser.add_argument(
        "--resolution", "-r",
        choices=["1K", "2K", "4K"],
        default="1K",
        help="Output resolution: 1K (default), 2K, or 4K"
    )
    parser.add_argument(
        "--aspect-ratio", "-a",
        choices=SUPPORTED_ASPECT_RATIOS,
        default=None,
        help=f"Output aspect ratio (default: model decides). Options: {', '.join(SUPPORTED_ASPECT_RATIOS)}"
    )
    parser.add_argument(
        "--api-key", "-k",
        help="Gemini API key (overrides GEMINI_API_KEY env var)"
    )

    args = parser.parse_args()

    # Get API key
    api_key = get_api_key(args.api_key)
    if not api_key:
        print("Error: No API key provided.", file=sys.stderr)
        print("Please either:", file=sys.stderr)
        print("  1. Provide --api-key argument", file=sys.stderr)
        print("  2. Set GEMINI_API_KEY environment variable", file=sys.stderr)
        sys.exit(1)

    # Import here after checking API key to avoid slow import on error
    from google import genai
    from google.genai import types
    from PIL import Image as PILImage

    # Initialise client — default to Vertex AI Express Mode (billing via GCP credits)
    use_vertex = os.getenv("NANOBANANA_USE_VERTEX", "1").lower() not in ("0", "false", "no")
    client = genai.Client(api_key=api_key, vertexai=use_vertex)

    # Set up output path
    output_path = Path(args.filename)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    # Load input images if provided (up to 14 supported)
    input_images = []
    output_resolution = args.resolution
    if args.input_images:
        if len(args.input_images) > 14:
            print(f"Error: Too many input images ({len(args.input_images)}). Maximum is 14.", file=sys.stderr)
            sys.exit(1)

        max_input_dim = 0
        for img_path in args.input_images:
            try:
                img = PILImage.open(img_path)
                input_images.append(img)
                print(f"Loaded input image: {img_path}")

                # Track largest dimension for auto-resolution
                width, height = img.size
                max_input_dim = max(max_input_dim, width, height)
            except Exception as e:
                print(f"Error loading input image '{img_path}': {e}", file=sys.stderr)
                sys.exit(1)

        # Auto-detect resolution from largest input if not explicitly set
        if args.resolution == "1K" and max_input_dim > 0:  # Default value
            if max_input_dim >= 3000:
                output_resolution = "4K"
            elif max_input_dim >= 1500:
                output_resolution = "2K"
            else:
                output_resolution = "1K"
            print(f"Auto-detected resolution: {output_resolution} (from max input dimension {max_input_dim})")

    # Build contents (images first if editing, prompt only if generating)
    if input_images:
        contents = [*input_images, args.prompt]
        img_count = len(input_images)
        print(f"Processing {img_count} image{'s' if img_count > 1 else ''} with resolution {output_resolution}...")
    else:
        contents = args.prompt
        print(f"Generating image with resolution {output_resolution}...")

    # Try each model in fallback chain
    fallback_models = get_fallback_models()
    last_error = None
    response = None

    for model_name in fallback_models:
        print(f"Trying model: {model_name}...")
        try:
            # Configure image generation based on model capabilities
            # gemini-2.5-flash-image supports image_size
            # gemini-3.1-flash-image-preview uses default config (image_size not supported)
            is_gemini31 = "gemini-3.1" in model_name
            is_gemini25 = "gemini-2.5" in model_name
            
            # Build image config kwargs based on model capabilities
            image_cfg_kwargs = {}
            if not is_gemini31:
                image_cfg_kwargs["image_size"] = output_resolution
            if args.aspect_ratio:
                image_cfg_kwargs["aspect_ratio"] = args.aspect_ratio

            if is_gemini31 and not image_cfg_kwargs:
                image_config = types.GenerateContentConfig()
            else:
                image_config = types.GenerateContentConfig(
                    response_modalities=["TEXT", "IMAGE"],
                    image_config=types.ImageConfig(**image_cfg_kwargs) if image_cfg_kwargs else None,
                )

            response = client.models.generate_content(
                model=model_name,
                contents=contents,
                config=image_config
            )

            # Check if response has image
            has_image = False
            if response.parts:
                for part in response.parts:
                    if part.inline_data is not None:
                        has_image = True
                        break

            if has_image:
                print(f"  ✓ Success with {model_name}")
                break
            else:
                print(f"  {model_name}: no image in response, trying next...")
                last_error = "No image in response"
                response = None
                continue

        except Exception as e:
            print(f"  {model_name} failed: {e}")
            last_error = e
            response = None
            continue

    if response is None:
        print(f"Error: All models failed. Last error: {last_error}", file=sys.stderr)
        sys.exit(1)

    # Process response and convert to PNG
    image_saved = False
    for part in response.parts:
        if part.text is not None:
            print(f"Model response: {part.text}")
        elif part.inline_data is not None:
            # Convert inline data to PIL Image and save as PNG
            from io import BytesIO

            # inline_data.data is already bytes, not base64
            image_data = part.inline_data.data
            if isinstance(image_data, str):
                # If it's a string, it might be base64
                import base64
                image_data = base64.b64decode(image_data)

            image = PILImage.open(BytesIO(image_data))

            # Ensure RGB mode for PNG (convert RGBA to RGB with white background if needed)
            if image.mode == 'RGBA':
                rgb_image = PILImage.new('RGB', image.size, (255, 255, 255))
                rgb_image.paste(image, mask=image.split()[3])
                rgb_image.save(str(output_path), 'PNG')
            elif image.mode == 'RGB':
                image.save(str(output_path), 'PNG')
            else:
                image.convert('RGB').save(str(output_path), 'PNG')
            image_saved = True

    if image_saved:
        full_path = output_path.resolve()
        print(f"\nImage saved: {full_path}")
        # OpenClaw parses MEDIA tokens and will attach the file on supported providers.
        print(f"MEDIA: {full_path}")
    else:
        print("Error: No image was generated in the response.", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
