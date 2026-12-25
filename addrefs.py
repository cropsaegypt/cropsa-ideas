import glob,os,json,sys
from PIL import Image
SITE='/downloads/cropsa-ideas-site'
s=open(SITE+'/data.js',encoding='utf8').read()
head=s[:s.index('{')]; body=s[s.index('{'):s.rindex('}')+1]; tail=s[s.rindex('}')+1:]
d=json.loads(body)
cards=[c for pf in ['fb','li','ig'] for c in d['cards'][pf]]
os.makedirs(SITE+'/refs',exist_ok=True)
done=[];unmatched=[]
for f in sorted(glob.glob('/downloads/*.png')):
    slug=os.path.basename(f).split('-')[0]
    if not (len(slug)>=10 and any(ch.isdigit() for ch in slug) and any(ch.isalpha() for ch in slug)): continue
    out=SITE+'/refs/%s.webp'%slug
    if os.path.exists(out): continue
    skip=set(open(SITE+'/refs-skip.txt').read().split()) if os.path.exists(SITE+'/refs-skip.txt') else set()
    if slug in skip: continue
    hits=[c for c in cards if slug in (c.get('ref') or '')]
    if not hits: unmatched.append(slug); continue
    im=Image.open(f).convert('RGB'); w,h=im.size
    if w>800: im=im.resize((800,round(h*800/w)),Image.LANCZOS)
    im.save(out,'WEBP',quality=80,method=6)
    for c in hits: c['refImg']='refs/%s.webp'%slug
    done.append((slug,[c['num'] for c in hits],os.path.getsize(out)//1024))
open(SITE+'/data.js','w',encoding='utf8').write(head+json.dumps(d,ensure_ascii=False,separators=(',',':'))+tail)
print('added',len(done));[print(' ',x) for x in done]
print('unmatched',unmatched)
wait=[c['num'] for c in cards if 'http' in (c.get('ref') or '') and not c.get('refImg')]
print('cards with ref link still waiting:',len(wait))
