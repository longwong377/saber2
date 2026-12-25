from PIL import Image; import glob,sys
l=sorted(f for f in glob.glob('store/frames/*.jpg') if len(sys.argv)<2 or any(f.split('/')[-1].startswith(a+'_') for a in sys.argv[1:])); W,H=480,270; im=Image.new('RGB',(W*3,H*((len(l)+2)//3)))
for i,f in enumerate(l): im.paste(Image.open(f).convert('RGB').resize((W,H)),((i%3)*W,(i//3)*H))
im.save('r13/j.png'); print([f.split('/')[-1] for f in l])
