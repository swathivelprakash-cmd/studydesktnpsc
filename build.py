import json,re,random,collections,sys
sys.path.insert(0,'.')
from syllabus import UNITS
random.seed(11)
d=json.load(open(sys.argv[1],encoding='utf-8'))
E=d['elements']
cl=lambda s:re.sub(r'\s+',' ',s.replace('\xa0',' ')).strip()
TA=r'[\u0B80-\u0BFF]'
lines=[]
for x in E:
    txt=x['text'] if x['type']=='paragraph' else '\n'.join(' – '.join(r) for r in x['rows'])
    for ln in txt.split('\n'): lines.append(cl(ln))
def uniq(a):
    s={}
    for k,v in a: s.setdefault(k,v)
    return list(s.items())
# --- technical terms (English -> Tamil)
tech=[]
for l in lines:
    m=re.match(r'^\d+\.\s*([A-Za-z][^\u0B80-\u0BFF–]{1,55}?)\s*[–-]\s*(.{1,45})$',l)
    if m and re.search(TA,m.group(2)) and not re.search(r'[A-Za-z]{4,}',m.group(2)): tech.append((m.group(1).strip(),m.group(2).strip().rstrip('.')))
tech=uniq(tech)
# --- word meanings (Tamil -> Tamil)
mean=[]
for l in lines:
    m=re.match(r'^\d+\.\s*('+TA+r'{2,18})\s*[–-]\s*('+TA+r'[\u0B80-\u0BFF ,]{1,28})$',l)
    if m: mean.append((m.group(1),m.group(2).strip()))
mean=uniq(mean)
# --- split / join
split=[];join=[]
for l in lines:
    l2=re.sub(r'^\d+[\.\)]\s*','',l)
    if '+' not in l2 or l2.count('=')!=1 or len(l2)>90: continue
    a,b=[cl(t).rstrip('?.') for t in l2.split('=')]
    P=re.compile(r'^'+TA+r'+( \+ '+TA+r'+){1,2}$')
    W=re.compile(r'^'+TA+r'{2,25}$')
    if '+' in a and '+' not in b:
        a2=re.sub(r'\s*\+\s*',' + ',a)
        if P.match(a2) and W.match(b): join.append((a2,b))
    elif '+' in b and '+' not in a:
        b2=re.sub(r'\s*\+\s*',' + ',b)
        if P.match(b2) and W.match(a): split.append((a,b2))
split=uniq(split);join=uniq(join)
Q=[]
def mk(items,unit,cat,qf,flip=False,cap=10**6,ef=''):
    items=items[:]; random.shuffle(items); items=items[:cap]
    pool=[(i[0] if flip else i[1]) for i in uniq(items)]
    for k,v in items:
        q,a=(v,k) if flip else (k,v)
        ds=random.sample([p for p in pool if p!=a],3)
        o=ds+[a];random.shuffle(o)
        Q.append({"u":unit,"c":cat,"q":qf%q,"o":o,"a":o.index(a),"ex":ef.format(k=k,v=v)})
mk(tech,"IV","தொழில்நுட்பச் சொற்கள்","“%s” – இதற்கான தமிழ்ச்சொல் எது?",ef="மூலப் பட்டியலின்படி “{k}” என்பதன் தமிழ்ச்சொல்: {v}.")
mk(mean,"II","சொற்பொருள்","“%s” – பொருள் என்ன?",ef="மூலப் பட்டியலின்படி “{k}” என்பதன் பொருள்: {v}.")
mk(split,"I","பிரித்தெழுதுக","“%s” – பிரித்து எழுதுக",ef="மூலப் பட்டியலின்படி: {k} = {v}.")
mk(join,"I","சேர்த்தெழுதுக","%s – சேர்த்து எழுதுக",ef="மூலப் பட்டியலின்படி: {k} = {v}.")
# fact pairs: long Tamil clue - short answer
fact=[]
for l in lines:
    m=re.match(r'^\d+\.\s*('+TA+r'[^–]{14,130}?)\s*[–-]\s*('+TA+r'[^–]{1,30}?)\.?$',l)
    if m and not re.search(r'[A-Za-z]',m.group(1)[:3]): fact.append((m.group(1),m.group(2)))
fact=uniq(fact)
fact=[(q,a) for q,a in fact if len(a.split())<=3 and '(' not in a and not re.search('கூறு|எழுது|தேர்|கிடைத்|வருவது|பொருள்',a+q[-12:])]
fact=[]  # auto fact-MCQs dropped: distractor quality too low
pool=[a for _,a in fact]
for q,a in fact:
    c=[p for p in pool if p!=a and 0.5<len(p)/max(len(a),1)<2]
    if len(c)<3: continue
    ds=random.sample(c,3);o=ds+[a];random.shuffle(o)
    Q.append({"u":"VII","c":"இலக்கியம் / பொது (தானியங்கி)","q":q,"o":o,"a":o.index(a)})
# real textbook MCQs that have an answer key line
EL=[(x['text'] if x['type']=='paragraph' else '') for x in E]
LAB='அஆஇஈஉ';LAT='ABCDE'
def li(c): return LAB.find(c) if c in LAB else LAT.find(c)
real=0
for i,t in enumerate(EL):
    m=re.match(r'^\s*விடை\s*:\s*([அஆஇஈஉA-E])\)',t.replace('\xa0',' '))
    if not m: continue
    j=i-1;opts=[]
    while j>=0 and re.match(r'^\s*[அஆஇஈஉA-E]\)',EL[j].replace('\xa0',' ')):
        opts.insert(0,cl(re.sub(r'^\s*[அஆஇஈஉA-E]\)\s*','',EL[j])));j-=1
    ai=li(m.group(1))
    if j<0 or len(opts)<3 or not 0<=ai<len(opts): continue
    keep=[k for k,o in enumerate(opts) if 'விடை தெரியவில்லை' not in o]
    if ai not in keep: continue
    o2=[opts[k] for k in keep]
    if len(set(o2))!=len(o2): continue
    Q.append({"u":"I","e":j,"c":"பாடநூல் வினாக்கள்","q":cl(re.sub(r'^\d+\.\s*','',EL[j])),"o":o2,"a":keep.index(ai)});real+=1
print('real answered mcqs',real)
unans=sum(1 for t in EL if re.search(r'(அ\)|\(அ\)|\(A\)).+\n?.*(ஆ\)|\(ஆ\)|\(B\))',t,re.S))
print('mcq-like stems (most without answer key):',unans)
Q=[x for x in Q if len(set(x['o']))==len(x['o'])]
for i,q in enumerate(Q): q["i"]=i
# --- notes
UN={"Unit I - Grammar":"I","Unit II - Vocabulary":"II","Unit III - Writing Skills":"III","Unit IV - Technical Terms":"IV","Unit V - Reading Comprehension":"V","Unit VI - Simple Translation":"VI","Unit VII - Literature and Tamil Scholars":"VII"}
N=[]
for x in E:
    if x['type']!='paragraph' or x['content_type'] not in('Explanation_or_Notes','Poem'): continue
    t=cl(x['text'].replace('\n',' / '))
    if len(t)<25: continue
    m=x['tnpsc_mapping']['matches']
    u=UN.get(m[0]['unit'],"G") if m else "G"
    N.append({"u":u,"t":m[0]['topic'] if m else "பொதுக் குறிப்பு","x":t[:700]})
print(len(tech),len(mean),len(split),len(join),len(Q),len(N),collections.Counter(n['u'] for n in N))
norm=lambda z:re.sub(r'[^\u0B80-\u0BFFA-Za-z]','',z)
TOP=[(t[0],[norm(k) for k in t[2]],(t[3] if len(t)>3 else None)) for u in UNITS for g in u[3] for t in g[1]]
UOF={t[0]:u[0] for u in UNITS for g in u[3] for t in g[1]}
ENTA=re.compile(r'^\d+\.\s*[A-Za-z][^\u0B80-\u0BFF–]{1,55}\s*[–-]\s*.*[\u0B80-\u0BFF]')
cur='x';TM=[]
for x in E:
    t=x['text'] if x['type']=='paragraph' else ''
    n=norm(t)
    if ENTA.match(cl(t)): TM.append('k1');continue
    if '+' in t and '=' in t and len(t)<90: TM.append('e1');continue
    if t and len(t)<=70 and not re.match(r'^\d+\.',t.strip()):
        for tid,ks,_ in TOP:
            if any(k and k in n for k in ks): cur=tid;break
    TM.append(cur)
CAT={"பிரித்தெழுதுக":"e1","சேர்த்தெழுதுக":"e1","தொழில்நுட்பச் சொற்கள்":"k1","சொற்பொருள்":"a9"}
for q in Q:
    q["t"]=TM[q["e"]] if "e" in q else CAT.get(q["c"],"x")
    q["un"]=UOF.get(q["t"],"I");q.pop("e",None);q.pop("u",None)
import hashlib,os
_seen=set();_Q=[]
for q in Q:
    h=hashlib.sha1('|'.join([q['t'],q['q'],q['o'][q['a']]]).encode('utf-8')).hexdigest()[:10]
    if h in _seen: continue
    _seen.add(h);q['id']='q'+h;_Q.append(q)
Q=_Q
_ex=json.load(open('explanations.json',encoding='utf-8')) if os.path.exists('explanations.json') else {}
for q in Q:
    q['_auto']=q.get('ex','')
    q['ex']=str(_ex.get(q['id'],'')).strip()   # only author-supplied explanations are stored; source-list ones are derived in the app
    q.pop('i',None)
_idx=[{"id":q['id'],"unit":q['un'],"topic":q['t'],"question":q['q'],"answer":q['o'][q['a']],"explanation":q['ex'] or q['_auto']} for q in Q]
for q in Q: q.pop('_auto',None)
json.dump(_idx,open('questions_index.json','w',encoding='utf-8'),ensure_ascii=False,indent=0)
REF=[]
cc=collections.Counter()
for x,tp in zip(E,TM):
    t=x['text'] if x['type']=='paragraph' else '\n'.join(' | '.join(r) for r in x['rows'])
    t=re.sub(r'[ \t\xa0]+',' ',t).strip()
    if len(t)<2: continue
    REF.append({"t":tp,"x":t});cc[tp]+=1
qc=collections.Counter(q["t"] for q in Q)
al={t[0]:t[3] for u in UNITS for g in u[3] for t in g[1] if len(t)>3}
SYL=[{"id":u[0],"n":u[1],"quota":u[2],"g":[{"n":g[0],"t":[{"id":t[0],"n":t[1],"c":cc[al.get(t[0],t[0])],"q":qc[al.get(t[0],t[0])],"al":al.get(t[0])} for t in g[1]]} for g in u[3]]} for u in UNITS]
print('unassigned content',cc['x'],'topics w/o content',[t[0] for u in UNITS for g in u[3] for t in g[1] if cc[al.get(t[0],t[0])]==0])
json.dump(REF,open("content.json","w",encoding="utf-8"),ensure_ascii=False,separators=(',',':'))
print('content items',len(REF))
json.dump({"q":Q,"s":SYL},open("data.json","w",encoding="utf-8"),ensure_ascii=False,separators=(',',':'))
import os;print(os.path.getsize("data.json"))

# ---- assemble into deploy folder (arg2), auto-bump sw.js CACHE_VERSION
import os,pathlib
out=pathlib.Path(sys.argv[2]);out.mkdir(exist_ok=True)
import shutil;shutil.copy('content.json',out/'content.json')
tpl=open('tpl.html',encoding='utf-8').read().replace('__DATA__',open('data.json',encoding='utf-8').read())
(out/'index.html').write_text(tpl,encoding='utf-8')
sw=out/'sw.js'
if sw.exists():
    t=sw.read_text();m=re.search(r"CACHE_VERSION='([a-z\-]+)v(\d+)'",t)
    if m: sw.write_text(t.replace(m.group(0),f"CACHE_VERSION='{m.group(1)}v{int(m.group(2))+1}'"));print('CACHE_VERSION ->',int(m.group(2))+1)
print('done',len(Q),'questions')
