# Compares two scan-dump.js outputs (old reader, new reader) and lists every screenshot where anything read differs.
# python3 tools/scan-compare.py old.jsonl new.jsonl
import json,sys
def load(f):
    d={}
    for l in open(f):
        x=json.loads(l);d[x['f']]=x
    return d
a,b=load(sys.argv[1]),load(sys.argv[2]);keys=['ok','n','cells','bon','rack','scores','vals','rv','ice','err']
both=sorted(set(a)&set(b));diff=[];hid=[]
for f in both:
    ch=[k for k in keys if a[f].get(k)!=b[f].get(k)]
    if ch:diff.append((f,ch))
    if b[f].get('hid'):hid.append((f,b[f]['hid']))
print('screenshots in both: %d (only old: %d, only new: %d)'%(len(both),len(set(a)-set(b)),len(set(b)-set(a))))
print('differences: %d'%len(diff))
for f,ch in diff:
    line=f+': '+', '.join(ch)
    if 'cells' in ch:
        x,y=a[f]['cells'].split(','),b[f]['cells'].split(',');n=b[f].get('n') or 15
        line+='  ['+'; '.join('row %d col %d: %r -> %r'%(i//n+1,i%n+1,x[i],y[i]) for i in range(min(len(x),len(y))) if x[i]!=y[i])+']'
    print(line)
print('tiles the new reader says a score badge hides: %d screenshots'%len(hid))
for f,h in hid:
    n=b[f].get('n') or 15;print(f+': '+', '.join('row %d col %d'%(i//n+1,i%n+1) for i in h))
