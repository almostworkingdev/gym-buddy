# Exercise art pipeline (parked — owner wants to workshop the look later)

Status: not shipped. Owner rejected stick figures, hand-coded 3D, and the first AI results ("still not feeling it").

## What works
1. **Blender 4.2** (`pip install bpy==4.2.0`, Python 3.11) + **MakeHuman MPFB2** (`git clone https://github.com/makehumancommunity/mpfb2`, assets CC0).
   - `boot.py` installs MPFB as a Blender extension; `people.py` builds a muscular male/female; `studio.py` dresses (shorts / leggings + top, shoes, hair, ponytail) and lights.
   - `depth_curl.py` poses the barbell curl (start/end), adds a barbell, renders a **depth map** and a **silhouette mask**.
2. **Stable Diffusion 1.5 + depth ControlNet on CPU** (~3 min / 512² image, ~6 min for a pair).
   - Models: `SG161222/Realistic_Vision_V5.1_noVAE` (CreativeML OpenRAIL-M), `lllyasviel/control_v11f1p_sd15_depth` (OpenRAIL), `stabilityai/sd-vae-ft-mse` (MIT). Needs the `gym-buddy` cloud environment (Hugging Face hosts allowed).
   - `gen_pair.py` renders start+end side by side in one 1024×512 image so it's the same person, then splits. Keep prompts under 77 CLIP tokens (clothes first).
   - `cutout.py` cuts the person out with the Blender mask and places them on the app background (#21242B).

## Open issues when we resume
- Look/physique not what the owner wants yet; tattoos inconsistent; slight darkness; occasional logo-like badges (must never ship).
- Next ideas: owner-chosen reference style, bigger physique, female test, inpaint badges, higher res.
