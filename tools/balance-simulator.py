# Balance simulator for docs/rules/test-rules.md. Run: python tools/balance-simulator.py
# Faithful to the written page. One bargain each: R=Red Mouth, B=Soft Hand, L=Blank Mask; price = a year (max health -1)
import random
SPOIL=2;MOUTH=2;BURN=5
D=lambda:random.randint(1,6)
TARGET=(0,3,4,5);WOUND=(0,1,2,3);SIZE={'S':1,'G':2,'P':4};OWN={'S':'R','G':'B','P':'L'}
class H:
    def __init__(s,k,b): s.k=k;s.max=s.hp=6-b;s.r=0;s.g=0;s.en=0;s.rel=[];s.dev=0;s.forget=2 if k=='L' else 0;s.lost=s.done=False;s.b=b;s.used=False;s.shield=2 if (k=='B' and b) else 0
def game(frm,deep,leave,barg=(1,1,1),greedcap=5,tide=9):
    hs=[H(k,b) for k,b in zip('RBL',barg)];R,B,L=hs
    sup={1:3,2:6,3:10**6};rel=list('SGP');random.shuffle(rel);edge=3;rnd=0;st=dict(caught=0,fights=0)
    def hurt(h,n):
        if n and h.shield: h.shield-=1;return
        h.hp=max(0,h.hp-n)
    up=lambda h:h.hp>0 and not h.lost and not h.done
    while True:
        rnd+=1;breath=glove=False
        for h in hs:
            a=2
            while a and up(h):
                full=h.g>=greedcap
                home=rnd>=leave+(1 if h.k=='L' and h.b and not h.used else 0) or h.hp<=2 or full
                tgt=next((q for q in range(frm,deep+1) if sup[q]>0 and q<=edge),0)
                if not tgt: home=True
                down=[x for x in hs if x.hp==0 and not x.lost and not x.done and x.r==h.r>0]
                if home:
                    if h.r==0:
                        if rnd>1 or not tgt: h.done=True
                        break
                    if down:
                        if a==2:
                            h.r-=1;down[0].r-=1;a=0;h.en=0
                            for x in(h,down[0]): x.done=x.r==0
                            continue
                        break
                    s=1
                    h.r-=s;h.en=0;a-=1
                    if h.r==0:h.done=True
                    continue
                if h.en:
                    a-=1
                    if h.forget: h.forget-=1;h.en=0;continue   # costs the action
                    st['fights']+=1
                    if h.k=='B' and 'G' in h.rel and not glove and h.max-h.hp>=2: glove=True;h.hp+=2;h.en=0;continue
                    bonus=h.dev+(MOUTH if h.k=='R' and h.b else 0)
                    ok=D()+bonus>=TARGET[h.r];hit=h
                    if not ok and h.k!='B' and up(B) and B.r==h.r and B.hp>2 and not breath: breath=True;ok=D()+bonus>=TARGET[h.r];hit=B
                    if not ok and h.k=='R' and h.g and h.hp<=3: h.g-=1;ok=True
                    if ok:
                        h.en=0;n=min(SPOIL,sup[h.r],5-h.g);h.g+=n;sup[h.r]-=n
                        if h.k=='R': h.dev=min(2,h.dev+1);h.hp=min(h.max,h.hp+('S' in h.rel))
                    else: hurt(hit,WOUND[h.r])
                    continue
                if h.r!=tgt: h.r+=1 if h.r<tgt else -1;a-=1;continue
                a-=1;d=D()
                if d<=2:h.en=1
                elif d==3:pass
                elif d==6 and h.r==3 and rel and sum(SIZE[x] for x in h.rel)+SIZE[rel[-1]]<=5:
                    x=rel.pop();h.rel.append(x)
                    if x in'SG' and OWN[x]!=h.k:h.hp=min(h.max,h.hp+1)
                    if x=='P' and h.k=='L':
                        t=min((y for y in hs if y.b and up(y)),key=lambda y:y.hp,default=None)
                        if t:t.max+=1;t.hp+=1
                else:
                    n=min(h.r,sup[h.r],5-h.g);h.g+=n;sup[h.r]-=n
        if up(B):
            c=[h for h in(R,L) if h.r==B.r and not h.lost and not h.done and h.hp<=2]
            if c and B.hp>3:
                h=min(c,key=lambda h:h.hp);n=min(2,h.max-h.hp);h.hp+=n;B.hp-=n
        for q in(2,3):
            here=[h for h in hs if h.r==q and up(h)]
            if here:
                g=max(here,key=lambda h:h.g)
                if g.g:g.g-=1
                else:
                    for h in here:hurt(h,1)
        if rnd+D()>=tide:
            for h in hs:
                if h.r==edge and not h.lost and not h.done:
                    if h.k=='L' and h.b and not h.used and h.hp>0: h.used=True;h.done=True;h.r=0;continue
                    h.g_old=h.g;h.g=0;h.rel=[];h.en=0
                    if h.hp==0:h.lost=True
                    else:
                        st['caught']+=1;hurt(h,2);h.r-=1;h.done=h.r==0
            edge-=1
        if edge==0 or all(h.lost or h.done for h in hs):break
        if not any(up(h) for h in hs):
            for h in hs:
                if not h.done:h.lost=True;h.g=0;h.rel=[]
            break
    al=[h for h in hs if not h.lost];g=sum(h.g for h in al);v=sum(SIZE[x] for h in al for x in h.rel)
    st.update(home=len(al)==3,sun=6-BURN+g,hold=len(al)==3 and g>=BURN,all=len(al)==3 and g>=BURN and g+v>=BURN+6,g=g,rel=sum(len(h.rel)for h in al),rnd=rnd)
    return st
def rep(lab,*a,n=20000,**k):
    rs=[game(*a,**k)for _ in range(n)];f=lambda c:sum(map(c,rs))/n
    print(f"{lab:30} home {f(lambda r:r['home']):.0%} sun held {f(lambda r:r['hold']):.0%} +debts {f(lambda r:r['all']):.0%} gems {f(lambda r:r['g']):.1f} relics {f(lambda r:r['rel']):.2f} rounds {f(lambda r:r['rnd']):.1f} caught {f(lambda r:r['caught']):.2f} fights {f(lambda r:r['fights']):.1f}")


if __name__=='__main__':
    for BURN in (4,5):
        random.seed(7);print('sun burns',BURN)
        rep('ring1 only',1,1,9)
        for l in(4,5,6):rep(f'1->2 leave{l}',1,2,l)
        for l in(4,5,6):rep(f'2->3 leave{l}',2,3,l)
        for l in(3,4,5,6,9):rep(f'3 leave{l}',3,3,l)
        for b in((0,0,0),(1,0,0),(0,1,0),(0,0,1),(1,1,1)): rep(f'  bargains {b} 3 leave5',3,3,5,barg=b)
    rs=[game(3,3,5) for _ in range(20000)]
    from collections import Counter
    print(sorted(Counter(r['rnd'] for r in rs).items()))
