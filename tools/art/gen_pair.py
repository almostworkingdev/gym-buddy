"""Both poses in one wide image so the AI draws the same person twice, then split."""
import os, sys, time, torch
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import gen
from gen import pipe, PEOPLE, NEG
def make_pair(d_start, d_end, sex, action, out_prefix, seed=11, steps=24):
    a = Image.open(d_start).convert('RGB').resize((512, 512)); b = Image.open(d_end).convert('RGB').resize((512, 512))
    depth = Image.new('RGB', (1024, 512)); depth.paste(a, (0, 0)); depth.paste(b, (512, 0))
    prompt = f'two photos side by side of the same person, full body, {PEOPLE[sex]}, {action}, plain dark studio, sharp focus'
    g = torch.Generator('cpu').manual_seed(seed); t = time.time()
    img = pipe(prompt, image=depth, negative_prompt=NEG + ', patch, badge, different person', num_inference_steps=steps, guidance_scale=6.0,
               controlnet_conditioning_scale=1.0, generator=g, width=1024, height=512).images[0]
    img.crop((0, 0, 512, 512)).save(f'{out_prefix}-start.png'); img.crop((512, 0, 1024, 512)).save(f'{out_prefix}-end.png')
    print('GEN_S', round(time.time() - t))
if __name__ == '__main__':
    make_pair(*sys.argv[1:6], seed=int(sys.argv[6]) if len(sys.argv) > 6 else 11)
