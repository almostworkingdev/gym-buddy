"""Turn a Blender depth render into a realistic gym photo (Stable Diffusion 1.5 + depth ControlNet, CPU)."""
import os, sys, time, torch
from PIL import Image
from diffusers import ControlNetModel, StableDiffusionControlNetPipeline, StableDiffusionControlNetImg2ImgPipeline, AutoencoderKL, DPMSolverMultistepScheduler
M = os.environ['MODELS']
torch.set_num_threads(4)
cn = ControlNetModel.from_pretrained(f'{M}/cn_depth', torch_dtype=torch.float32)
vae = AutoencoderKL.from_pretrained(f'{M}/vae', torch_dtype=torch.float32)
pipe = StableDiffusionControlNetPipeline.from_pretrained(f'{M}/rv51', controlnet=cn, vae=vae, torch_dtype=torch.float32, safety_checker=None)
pipe.scheduler = DPMSolverMultistepScheduler.from_config(pipe.scheduler.config, algorithm_type='dpmsolver++', solver_type='midpoint', use_karras_sigmas=True, final_sigmas_type='zero')
PEOPLE = {
    'male': 'young man wearing long loose black basketball shorts to the knees and white sneakers, shirtless, muscular fitness model, broad shoulders, big arms, six-pack abs, tanned, short dark fade haircut',
    'female': 'young woman wearing a black sports bra, black full-length leggings and white sneakers, athletic toned fitness model, defined abs, tanned, long dark hair in a high ponytail',
}
NEG = 'briefs, trunks, speedo, underwear, bodybuilding competition, logo, brand, swoosh, emblem, cartoon, 3d render, cgi, doll, deformed, extra limbs, extra fingers, bad hands, bad anatomy, blurry, lowres, watermark, text, logo, cropped, out of frame, ugly face'
img2img = StableDiffusionControlNetImg2ImgPipeline(**pipe.components)
def make(depth_path, sex, action, out, seed=7, steps=22, like=None, strength=0.62):
    """like: an earlier picture to copy face, clothes, colours and backdrop from (same person, new pose)."""
    depth = Image.open(depth_path).convert('RGB').resize((512, 512))
    prompt = f'photo, full body, {PEOPLE[sex]}, {action}, plain dark studio, sharp focus'
    g = torch.Generator('cpu').manual_seed(seed)
    t = time.time()
    args = dict(negative_prompt=NEG, num_inference_steps=steps, guidance_scale=6.0, controlnet_conditioning_scale=0.95, generator=g)
    if like:
        img = img2img(prompt, image=Image.open(like).convert('RGB'), control_image=depth, strength=strength, **args).images[0]
    else:
        img = pipe(prompt, image=depth, width=512, height=512, **args).images[0]
    img.save(out); print('GEN_S', round(time.time() - t), out)
if __name__ == '__main__':
    make(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], int(sys.argv[5]) if len(sys.argv) > 5 else 7, like=os.environ.get('LIKE') or None)
