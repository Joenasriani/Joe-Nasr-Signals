# Homepage thumbnail AI enhancement (preview)

Original artwork remains unchanged. Six 2× AI derivatives are served only at minimum width 1200 CSS pixels; originals remain the image fallbacks and in public archive/metadata. Existing source-resolution frame constraints remain in place. No generated or inferred details are represented as genuine original high-resolution masters.

| Original | AI variant | Pixels | Model | Original bytes | WebP bytes |
|---|---|---|---|---:|---:|
| /assets/newwebsite/chopard.jpg | /assets/newwebsite/chopard-ai-2x.webp | 960×720 | Real-ESRGAN x2plus | 19741 | 15346 |
| /assets/interactive-featured/ascension-cover.webp | /assets/interactive-featured/ascension-cover-swin2sr-2x.webp | 630×500 | Swin2SR classical x2 | 11028 | 21530 |
| /assets/animation-cgi/daoversal.jpg | /assets/animation-cgi/daoversal-ai-2x.webp | 1660×934 | Real-ESRGAN x2plus | 22677 | 19388 |
| /assets/animation-cgi/earn-games.jpg | /assets/animation-cgi/earn-games-ai-2x.webp | 1746×982 | Real-ESRGAN x2plus | 45062 | 52962 |
| /assets/music-featured/adjust.jpg | /assets/music-featured/adjust-ai-2x.webp | 1660×934 | Real-ESRGAN x2plus | 32728 | 40990 |
| /assets/music-featured/victory.jpg | /assets/music-featured/victory-ai-2x.webp | 1746×982 | Real-ESRGAN x2plus | 36197 | 33714 |

Asset audit: 37 source variants across the 31 selected homepage thumbnail positions, including six existing desktop-only original-source upgrades. Six lower-resolution desktop candidates processed; the remainder retained (native pixels appropriate at typical 1× display, existing high-resolution variants, or text-bearing covers/banners where faithfulness is paramount). Ascension Real-ESRGAN result rejected because it corrupted subtitle lettering; Swin2SR classical x2 derivative preserves legibility. No face-restoration stage. Visual comparisons reviewed at source and enhanced size.

Model provenance: RealESRGAN_x2plus upstream weights https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.1/RealESRGAN_x2plus.pth ; ONNX export https://huggingface.co/skillsafe-ai/realesrgan-x2plus, SHA256 7eb5e9eb507df603c0c04b49b23c86a362e0a01575bfbbac891d970f9c331888. Swin2SR classical x2 ONNX export https://huggingface.co/Xenova/swin2SR-classical-sr-x2-64, SHA256 6dde3fe2440543ccae7c40d175609f83c18aeaa3d8456745c4329ef97ae744bd. Local CPU ONNX Runtime inference with overlapping contextual tiles; RGB input/output, exact 2×, no crop, no paid service. WebP quality 85 for photographic/CGI/music and 92 for Ascension, method 6. PNG intermediates not committed. Combined selected desktop assets 167433 → 183930 bytes; originals remain in repository. Mobile bytes unchanged. Source imagery is not recovered native detail; owner preview decision pending.
