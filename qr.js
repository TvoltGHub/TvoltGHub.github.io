// Minimal QR code generator (byte mode, ECC level M, versions 1-10). qr(text) -> array of rows of 0/1.
function qr(text){
  const data=[...new TextEncoder().encode(text)];
  const TOTAL=[0,26,44,70,100,134,172,196,242,292,346],ECC=[0,10,16,26,18,24,16,18,22,22,26],BLK=[0,1,1,1,2,2,4,4,4,5,5];
  const ALIGN=[[],[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
  let v=1;for(;v<=10;v++){if(4+(v<10?8:16)+8*data.length<=(TOTAL[v]-ECC[v]*BLK[v])*8)break}
  if(v>10)return null;
  const dcw=TOTAL[v]-ECC[v]*BLK[v],bits=[];
  const put=(x,n)=>{for(let i=n-1;i>=0;i--)bits.push((x>>>i)&1)};
  put(4,4);put(data.length,v<10?8:16);data.forEach(b=>put(b,8));
  put(0,Math.min(4,dcw*8-bits.length));while(bits.length%8)bits.push(0);
  const cw=[];for(let i=0;i<bits.length;i+=8)cw.push(parseInt(bits.slice(i,i+8).join(''),2));
  for(let p=0xEC;cw.length<dcw;p^=0xEC^0x11)cw.push(p);
  // Reed-Solomon over GF(256)
  const EXP=[],LOG=[];for(let i=0,x=1;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=0x11D}
  const mul=(a,b)=>a&&b?EXP[(LOG[a]+LOG[b])%255]:0;
  const e=ECC[v];let gen=[1];
  for(let i=0;i<e;i++){const n=new Array(gen.length+1).fill(0);gen.forEach((c,j)=>{n[j]^=c;n[j+1]^=mul(c,EXP[i])});gen=n}
  const rs=d=>{const r=new Array(e).fill(0);for(const b of d){const f=b^r.shift();r.push(0);if(f)gen.slice(1).forEach((c,i)=>r[i]^=mul(c,f))}return r};
  const nb=BLK[v],sl=Math.floor(TOTAL[v]/nb)-e,nlong=TOTAL[v]%nb,blocks=[],ecs=[];
  for(let i=0,k=0;i<nb;i++){const n=sl+(i>=nb-nlong?1:0),d=cw.slice(k,k+n);k+=n;blocks.push(d);ecs.push(rs(d))}
  const fin=[];for(let i=0;i<=sl;i++)blocks.forEach(b=>{if(i<b.length)fin.push(b[i])});
  for(let i=0;i<e;i++)ecs.forEach(b=>fin.push(b[i]));
  // matrix
  const N=v*4+17,M=Array.from({length:N},()=>new Array(N).fill(0)),F=Array.from({length:N},()=>new Array(N).fill(false));
  const set=(x,y,d)=>{if(x>=0&&y>=0&&x<N&&y<N){M[y][x]=d?1:0;F[y][x]=true}};
  for(let i=0;i<N;i++){set(6,i,i%2==0);set(i,6,i%2==0)}
  for(const [cx,cy] of [[3,3],[N-4,3],[3,N-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,d!=2&&d!=4)}
  const A=ALIGN[v],an=A.length;
  A.forEach((cx,i)=>A.forEach((cy,j)=>{if((i==0&&j==0)||(i==0&&j==an-1)||(i==an-1&&j==0))return;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(cx+dx,cy+dy,Math.max(Math.abs(dx),Math.abs(dy))!=1)}));
  const fmt=m=>{const d=m;let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=((d<<10)|r)^0x5412,g=i=>(b>>>i)&1;
    for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));for(let i=9;i<15;i++)set(14-i,8,g(i));
    for(let i=0;i<8;i++)set(N-1-i,8,g(i));for(let i=8;i<15;i++)set(8,N-15+i,g(i));set(8,N-8,1)};
  fmt(0);
  if(v>=7){let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=(v<<12)|r;for(let i=0;i<18;i++){const x=N-11+i%3,y=Math.floor(i/3),g=(b>>>i)&1;set(x,y,g);set(y,x,g)}}
  const base=M.map(r=>r.slice()),fn=F.map(r=>r.slice());
  for(let i=0,right=N-1;right>=1;right-=2){if(right==6)right=5;for(let vt=0;vt<N;vt++)for(let j=0;j<2;j++){const x=right-j,up=((right+1)&2)==0,y=up?N-1-vt:vt;if(!fn[y][x]&&i<fin.length*8){base[y][x]=(fin[i>>>3]>>>(7-(i&7)))&1;i++}}}
  const MASK=[(x,y)=>(x+y)%2==0,(x,y)=>y%2==0,(x,y)=>x%3==0,(x,y)=>(x+y)%3==0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2==0,(x,y)=>x*y%2+x*y%3==0,(x,y)=>(x*y%2+x*y%3)%2==0,(x,y)=>((x+y)%2+x*y%3)%2==0];
  let best=null,bp=1e9;
  for(let m=0;m<8;m++){
    const T=base.map((r,y)=>r.map((c,x)=>fn[y][x]?c:c^(MASK[m](x,y)?1:0)));
    Object.assign(M,T);Object.keys(F);
    // draw format bits for this mask onto T
    const save=M.map(r=>r.slice());for(let y=0;y<N;y++)for(let x=0;x<N;x++)M[y][x]=T[y][x];fmt(m);
    const R=M.map(r=>r.slice());let p=0;
    for(let a=0;a<N;a++){let rr=1,cc=1;for(let b=1;b<N;b++){rr=R[a][b]==R[a][b-1]?rr+1:(rr>=5&&(p+=rr-2),1);cc=R[b][a]==R[b-1][a]?cc+1:(cc>=5&&(p+=cc-2),1)}if(rr>=5)p+=rr-2;if(cc>=5)p+=cc-2}
    for(let y=0;y<N-1;y++)for(let x=0;x<N-1;x++)if(R[y][x]==R[y][x+1]&&R[y][x]==R[y+1][x]&&R[y][x]==R[y+1][x+1])p+=3;
    if(p<bp){bp=p;best=R}
  }
  return best;
}
function qrCanvas(text,px){
  const m=qr(text);if(!m)return null;const n=m.length,q=4,s=Math.max(2,Math.floor(px/(n+q*2))),c=document.createElement('canvas');
  c.width=c.height=(n+q*2)*s;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000';
  m.forEach((r,y)=>r.forEach((d,x)=>{if(d)g.fillRect((x+q)*s,(y+q)*s,s,s)}));return c;
}
if(typeof module!=='undefined')module.exports={qr};
