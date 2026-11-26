"""Cut the AI picture out with the Blender silhouette and place it on the app background."""
import sys
from PIL import Image, ImageFilter
img, mask, out = sys.argv[1:4]
m = Image.open(mask).convert('L').resize((512, 512)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
a = Image.open(img).convert('RGBA'); a.putalpha(m)
a.save(out)                                                   # transparent PNG for the app
bg = Image.new('RGBA', a.size, (33, 36, 43, 255)); bg.alpha_composite(a); bg.convert('RGB').save(out.replace('.png', '-preview.png'))
