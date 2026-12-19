// MINT / 16   Node 20+   65816 assembler and sound bank
const fs=require('fs'),rom=Buffer.alloc(131072,255),sp=Buffer.alloc(65536)
let pc=32768,labels={},fix=[],uid=0
function byte(...v){for(let n of v)rom[pc++-32768]=n&255}
function word(n){byte(n,n>>8)}
function label(n){if(n in labels)throw Error(n);labels[n]=pc}
let ops=Object.fromEntries('lda-ad sta-8d stz-9c ldx-ae stx-8e ldy-ac sty-8c inc-ee dec-ce adc-6d sbc-ed cmp-cd and-2d andy-39 ora-0d eor-4d bit-2c jmp-4c jsr-20 rts-60 tax-aa txa-8a tay-a8 tya-98 inx-e8 dex-ca iny-c8 dey-88 asl-0a lsr-4a pha-48 pla-68 phx-da plx-fa clc-18 sec-38 sei-78 cld-d8 xce-fb txs-9a nop-ea rep-c2 sep-e2 beq-f0 bne-d0 bpl-10 bmi-30 bcc-90 bcs-b0 bra-80 lda#-a9 ldx#-a2 ldy#-a0 adc#-69 sbc#-e9 cmp#-c9 cpx#-e0 cpxfix-ec cpy#-c0 and#-29 ora#-09 eor#-49 ldax-bd lday-b9 ldyX-bc stax-9d stay-99 incx-fe decx-de adcx-7d cmpx-dd orax-1d sbcx-fd'.split(' ').map(t=>{let [a,b]=t.split('-');return [a,parseInt(b,16)]}))
function a(s){let t=s.trim().split(/\s+/);while(t.length){
let k=t.shift();if(k.endsWith(':')){label(k.slice(0,-1));continue}
if(!(k in ops))throw Error(k)
byte(ops[k]);if('rts tax txa tay tya inx dex iny dey asl lsr pha pla phx plx clc sec sei cld xce txs nop'.split(' ').includes(k))continue
let v=t.shift(),branch=k.startsWith('b')&&k!='bit',small=branch||k=='sep'||k=='rep'||v.startsWith('!')
if(v.startsWith('!'))v=v.slice(1)
if(isNaN(+v)){fix.push([pc,v,branch]);v=0}
small?byte(+v):word(+v)
}}
function cond(test,body){let l='skip'+uid++;a(test+' '+l);body();label(l)}
// IPL load at 0200. SPC loop commits one DSP write per token.
let pos=2048,id=0
function sample(w,loop){
let d=1024+4*id++;sp.writeUInt16LE(pos,d);sp.writeUInt16LE(pos,d+2)
let norm=23000/Math.max(...w.map(Math.abs))
for(let i=0;i<w.length;i+=16){
let b=w.slice(i,i+16).map(x=>x*norm),shift=Math.max(0,Math.ceil(Math.log2(Math.max(...b.map(Math.abs))/7)))
sp[pos++]=shift*16+(i+16==w.length?loop?3:1:0)
let q=x=>Math.max(-8,Math.min(7,Math.round(x/2**shift)))&15
for(let j=0;j<16;j+=2)sp[pos++]=q(b[j])*16+q(b[j+1])
}}
const arr=(n,f)=>Array.from({length:n},(_,i)=>f(i)),sin=Math.sin,pi=Math.PI*2
for(let type=0;type<3;type++)for(let r=1;r<=8;r++)for(let h=1;h<=8;h++)sample(arr(64,i=>{
let x=pi*i/64
if(type==1)return sin(x+h*.45*sin(x*r))
return arr(20,j=>{let k=j+1;return type==0?sin(k*x)*Math.cos(k*r*.16)/k/(1+(k/(h*1.6))**4):sin(k*x)*(k==1?1:(k%r==0?.9:.15)*Math.exp(-k/(h*1.3)))}).reduce((a,b)=>a+b)
}),true)
// Keep the single-note wave bank in cartridge ROM. Only the four selected
// patches need to be resident on the SPC at boot.
const singleWaves=Buffer.from(sp.subarray(2048,pos))
sp.fill(0,2048,pos);pos=2048
let seed=92833
const drums=['KICK','SNARE','C HAT','O HAT','CLAP','RIM','TOM LO','TOM HI','COWBELL','RIDE','CRASH','SHAKER']
for(let m=0;m<3;m++)for(let j=0;j<12;j++){
let prev=0
sample(arr([3200,1920,864,2400,1904,640,2400,1744,1488,2688,3200,960][j],i=>{
let t=i/8000,n=(seed=seed*16807%2147483647)/1073741824-1,z=(n-prev)*.55;prev=n
let p=pi*t*[1.1,.94,1][m],s=f=>sin(f*p),metal=(s(1707)+s(2716)+s(3218))*.22
let v=[sin(p*(53+95*Math.exp(-42*t)))*Math.exp(-t*[14,7,10][m])+n*.28*Math.exp(-300*t),
(s(189)*.55+n*.85)*Math.exp(-19*t),(z+metal)*Math.exp(-42*t),(z+metal)*Math.exp(-10*t),n*Math.exp(-17*t)*(1+.7*sin(t*410)),(s(510)+s(1610))*Math.exp(-70*t),s(99+55*Math.exp(-25*t))*Math.exp(-11*t),s(168+60*Math.exp(-30*t))*Math.exp(-15*t),(s(540)+s(800))*Math.exp(-16*t),(metal+z*.55)*Math.exp(-8*t),(z+metal*.45)*Math.exp(-7*t),z*Math.exp(-36*t)][j]
return m==0?Math.round(v*20)/20:m==1?v:Math.tanh(2*v)
}),false)}
// Root cycles, voice cycles and semitone labels. Integer periods give
// seamless loops with near-just tuning. 32 samples per root period.
const chords=[
 ['ROOT',1,[1],[0]],
 ['MAJOR',4,[4,5,6],[0,4,7]],
 ['MINOR',10,[10,12,15],[0,3,7]],
 ['PERFECT 5TH',2,[2,3],[0,7]],
 ['DOMINANT 7',24,[24,30,36,43],[0,4,7,10]],
 ['MAJOR 7',8,[8,10,12,15],[0,4,7,11]],
 ['MINOR 7',10,[10,12,15,18],[0,3,7,10]],
 ['6TH',12,[12,15,18,20],[0,4,7,9]],
 ['ADD9',8,[8,10,12,18],[0,4,7,14]],
 ['MIN ADD9',20,[20,24,30,45],[0,3,7,14]],
 ['ADD11',12,[12,15,18,32],[0,4,7,17]],
 ['9TH',24,[24,30,36,43,54],[0,4,7,10,14]],
 ['11TH',24,[24,30,36,43,54,64],[0,4,7,10,14,17]],
 ['13TH',24,[24,30,36,43,54,64,80],[0,4,7,10,14,17,21]],
 ['POWER 5',2,[2,3,4],[0,7,12]],
 ['MAJ / 3',8,[5,8,10,12],[-8,0,4,7]],
 ['MAJ / 5',4,[3,4,5,6],[-5,0,4,7]],
 ['MIN / B3',10,[6,10,12,15],[-9,0,3,7]],
 ['MIN / 5',20,[15,20,24,30],[-5,0,3,7]],
 ['MAJ / B7',8,[7,8,10,12],[-2,0,4,7]],
 ['SUS2',8,[8,9,12],[0,2,7]],
 ['SUS4',6,[6,8,9],[0,5,7]]
]
const count=chords.length-1
id=0
for(let type=0;type<3;type++)for(const [name,r,voices] of chords.slice(1)){
 let length=r*32
 if(pos<0xc000&&pos+length/16*9>0xc000)pos=0xc800
 sample(arr(length,i=>voices.reduce((s,n,j)=>{
 let x=pi*n*i/length+j*.47
 return s+(type==0?sin(x)+.27*sin(2*x)+.12*sin(3*x):type==1?sin(x+.34*sin(2*x)):sin(x)+.22*sin(3*x)+.09*sin(4*x))*(j?.83:1)
 },0)),true)
}
console.log('SPC',pos,id);if(pos>0xe000)throw Error('bank')
// Mint16 v1.3 - clear echo RAM and wait 21 frames before enabling echo writes.
// DSP register addresses <128. Higher addresses write custom BRR pages.
let driver=[0xcd,0,0x8f,0,8,0x8f,0,0xf4]
let again=driver.length
driver.push(0xe4,0xf4,0x64,8,0xf0,0xfa,0xc4,8,0xe4,0xf5,0x30,8,
 0xc4,0xf2,0xfa,0xf6,0xf3,0x2f,10,0x00,
 0xc4,0x0b,0xfa,0xf7,0x0a,0xe4,0xf6,0xc7,0x0a,
 0xe4,8,0xc4,0xf4,0x2f)
driver.push((again-driver.length-1)&255)
sp.set(driver,512)
for(let i=0;i<8;i++){let p=1024+4*(228+i);sp.writeUInt16LE(0xc000+i*256,p);sp.writeUInt16LE(0xc000+i*256,p+2)}
// 8 sets of nibble transfer curves, each with 8 depths. Packed into bank 3.
let curves=[0,4,6,7,10,12,14,16]
for(let e=0;e<8;e++)for(let d=0;d<8;d++)for(let j=0;j<256;j++){
let x=j>>4,y=j&15;x=x>7?x-16:x;y=y>7?y-16:y
let q=(v,u)=>{let g=(d+1)/8
let z=[v,Math.round(v/(2+(d>>1)))*(2+(d>>1)),v+(u-v)*g*.42,v+((seed=seed*16807%2147483647)/1073741824-1)*g*3,6*Math.tanh(v*(1+g)/7),v*(1+g*3),Math.sign(v)*Math.min(Math.abs(v),7-4*g)*(1+g*.6),6*Math.tanh((v+g)*(1+2*g)/6)-g][e]
return Math.max(-8,Math.min(7,Math.round(z)))&15}
rom[114688+e*2048+d*256+j]=q(x,y)*16+q(y,x)
}
sp.copy(rom,32768,512,0xfc00)
a('sei clc xce cld rep 48 ldx# 8191 txs sep 32 lda# !128 sta 0x2100 stz 0x4200 stz 0x420c rep 32 ldx# 0 clear: lda# 0 stax 0 inx inx cpx# 7936 bne clear')
a('ipl: lda 0x2140 cmp# 0xbbaa bne ipl lda# 512 sta 0x2142 lda# 0x01cc sta 0x2140 sep 32 ack: lda 0x2140 cmp# !204 bne ack ldx# 0 send:')
byte(0xbf,0,128,1);a('sta 0x2141 txa sta 0x2140 wait: cmp 0x2140 bne wait inx cpx# 32768 bne banktest bra second banktest: bra send second:')
byte(0xbf,0,0,2);a('sta 0x2141 txa sta 0x2140 wait2: cmp 0x2140 bne wait2 inx cpx# 64000 bne second rep 32 lda# 512 sta 0x2142 lda# 2 sta 0x2140 sep 32 ready: lda 0x2140 bne ready rep 32')
function dsp(reg,val){a('lda# '+reg+' sta 0x2141 '+val+' jsr write')}
for(let [r,v] of [[108,0x60],[92,255],[76,0],[61,0],[45,0],[77,0],...arr(8,i=>[15+16*i,0]),...arr(8,i=>[i*16,0]),...arr(8,i=>[i*16+1,0]),[93,4],[12,100],[28,100],[44,0],[60,0],[13,62],[109,224],[125,3],[15,127],[76,0],[92,255],[108,32]])dsp(r,'lda# '+v)
a('jmp video write: sep 32 sta 0x2142 inc 0 lda 0 sta 0x2140 sync: cmp 0x2140 bne sync rep 32 rts')

// video mode 0, tilemap at VRAM word 1000
a('video: sep 32 stz 0x2105 stz 0x210b lda# !1 sta 0x4200 lda# !16 sta 0x2107 lda# !1 sta 0x212c stz 0x2121 lda# !128 sta 0x2115 stz 0x2116 stz 0x2117 lda# !255 sta 0x210e sta 0x210e stz 0x210d stz 0x210d ldx# 0 colors: ldax palette sta 0x2122 inx cpx# 64 bne colors ldx# 0 font: ldax tiles sta 0x2118 inx ldax tiles sta 0x2119 inx cpx# 4096 bne font rep 32')
function set(addr,v){a('lda# '+v+' sta '+addr)}
a('lda 0x213f and# 16 beq ntsc lda# 750 bra tv ntsc: lda# 901 tv: sta 156');set(10,120);set(16,15)
let demo=[[24,0,0,24,0,36,0,0,20,0,0,20,0,31,0,0],[48,0,0,0,51,0,55,0,0,0,58,0,55,0,51,0],[0,0,43,0,0,0,0,46,0,0,39,0,0,0,43,0],[36,0,0,0,0,0,0,0,32,0,0,0,0,0,0,0]]
for(let i=0;i<8;i++){
let b=512+64*i
;[i%3,[0,13,16,8,0,1,2,4][i],[0,1,2,1,3,3,3,3][i],[0,2,2,3,6,6,5,4][i],i==3?4:0,i==3?7:3,[12,8,7,6,14,12,8,8][i],[8,10,5,8,8,8,11,6][i],0,0,0,i==1?1:0,4,0,4,0,4].forEach((v,j)=>set(b+j*2,v))
for(let j=0;j<16;j++){let n=i<4?demo[i][j]:[j%4==0,j%8==4,j%2==0,j==12][i-4]?36:0
if(n){set(4096+512*i+4*j,n);set(4098+512*i+4*j,(i==3?7:i==2?3:1)*256+(j%4?10:14))}}
}
// buttons high byte B Y select start up down left right / A X L R
for(let i=3;i>=0;i--){set(2,i);a('jsr selectTrack jsr render')}
a('loop: lda 0x4212 and# 128 bne loop vb: lda 0x4212 and# 128 beq vb sep 32 lda# !16 sta 0x2117 stz 0x2116 rep 32 lda# 0x1801 sta 0x4300 lda# 2048 sta 0x4302 stz 0x4304 lda# 1792 sta 0x4305 sep 32 lda# !1 sta 0x420b lda# !15 sta 0x2100 rep 32')
a('lda 0x4212 and# 1 bne joydone bra readjoy joydone: lda 0x4212 and# 1 bne joydone readjoy: lda 20 eor# 65535 and 0x4218 sta 18 lda 0x4218 cmp 20 beq held stz 46 bra keys held: inc 46 lda 46 cmp# 20 bcc keys and# 3 bne keys lda 20 and# 3840 ora 18 sta 18 keys: lda 0x4218 sta 20 inc 22 jsr armEcho jsr selectTrack jsr input jsr audition jsr audio jsr selectTrack lda 18 bne redraw lda 22 cmp# 2 bcc redraw lda 4 bne noDraw lda 60 beq noDraw ldx# 30 lda# 32 clearHead: stax 2520 dex dex bpl clearHead jsr head noDraw: jmp loop redraw: jsr draw jmp loop')
a('selectTrack: lda 2 asl asl asl asl asl asl clc adc# 512 sta 24 tax jsr ptr lda 8 asl asl clc adc 26 sta 48 rts ptr: txa sec sbc# 512 asl asl asl clc adc# 4096 sta 26 ldax 20 asl asl asl asl asl clc adc 26 sta 26 rts')
function key(mask,fn){cond('lda 18 and# '+mask+' beq',fn)}
a('armEcho: lda 22 cmp# 21 bne echoDone')
dsp(108,'lda# 0');dsp(44,'lda# 41');dsp(60,'lda# 41')
a('echoDone: rts input:')
key(4096,()=>a('lda 12 eor# 1 sta 12 lda# 15 sta 16 lda 156 sec sbc 10 sta 14 lda# 65535 sta 120 jsr silence rts'))
function move(addr,d,n){a('lda '+addr+' clc adc# '+(n+d)+' cmp# '+n+' bcc m'+uid+' sec sbc# '+n+' m'+uid+++': cmp# '+n+' bcc m'+uid+' sec sbc# '+n+' m'+uid+++': sta '+addr)}
// Select advances once per press. Page 7 (Faders) follows page 4 (Mixer).
key(8192,()=>a('lda 4 asl tax ldax nextPage sta 4 stz 6 rts'))
a('lda 4 cmp# 7 bne commonKeys jmp mixerKeys nextPage:')
;[1,2,3,4,7,6,0,5].forEach(word)
a('commonKeys:')
for(let [k,d] of [[32,-1],[16,1]])key(k,()=>{move(2,d,8);a('jsr clampRow rts')})
a('lda 4 beq gridmoves jmp pages gridmoves:')
for(let [k,d] of [[2048,-1],[1024,1],[512,-1],[256,1]])key(k,()=>move(k>=1024?2:8,d,k>=1024?8:16))
a('jmp gridkeys pages:')
key(32768,()=>a('stz 4 stz 6 rts'))
a('lda 4 asl tax jsr rowCount sta 50')
for(let [k,d] of [[2048,-1],[1024,1]])key(k,()=>a('lda 6 clc adc# '+d+' bpl ok'+uid+' lda 50 decfix'+uid+': sec sbc# 1 ok'+uid+': cmp 50 bcc save'+uid+' lda# 0 save'+uid+++': sta 6 rts'))
// descriptor index page*16+row*2
a('jsr field')
key(64,()=>a('jmp special'))
a('lda 18 and# 896 bne doing rts doing: lda 54 cmp# 190 bcs editnow cmp# 100 bcc editnow lda 18 and# 128 bne doaction rts doaction: jmp act editnow: lda 18 and# 512 beq plus lda 58 bne minus lda 56 bra saveValue minus: sec sbc# 1 bra saveValue plus: lda 58 cmp 56 bcc plus1 lda# 0 bra saveValue plus1: clc adc# 1 saveValue: sta 58 lda 54 cmp# 200 bne notNote ldx 48 ldax 2 bne notNote lda# 268 stax 2 notNote: lda 54 cmp# 203 bne checkTempo lda 58 bne validTempo lda 18 and# 512 beq minLength lda# 16 bra setLength minLength: lda# 1 setLength: sta 58 bra validTempo checkTempo: cmp# 190 bne validTempo lda 58 cmp# 40 bcs validTempo lda 18 and# 512 beq minTempo lda# 240 bra tempoSet minTempo: lda# 40 tempoSet: sta 58 validTempo: jsr prepareNote lda 58 ldx 52 sep 32 stax 0 rep 32 lda 4 cmp# 3 beq changed cmp# 2 bne endEdit lda 6 cmp# 2 bcs changed lda 2 cmp# 4 bcs endEdit jsr preset changed: jsr render endEdit: rts')
a('gridkeys: ldx 24')
key(64,()=>a('ldax 16 eor# 1 stax 16 rts'))
key(16384,()=>a('ldax 18 eor# 1 stax 18 rts'))
key(32768,()=>a('lda# 1 sta 4 stz 6 jmp ensure'))
key(128,()=>a('ldx 48 ldax 0 beq ensure lda# 0 stax 0 rts'))
a('rts ensure: ldx 48 ldax 0 bne ensured lda# 36 stax 0 lda# 268 stax 2 ensured: rts')
a('prepareNote: lda 54 cmp# 201 beq chordEdit cmp# 200 bne keepChord lda 58 bne keepChord ldx 48 lda# 0 stax 0 keepChord: rts chordEdit: jmp ensure')
a('special: lda 4 cmp# 3 bne special2 lda 6 and# 6 asl clc adc 24 tax cmp 24 beq downswap dex dex dex dex downswap: ldax 22 pha ldax 26 stax 22 pla stax 26 ldax 24 pha ldax 28 stax 24 pla stax 28 jmp render special2: cmp# 1 bne special3 ldx 48 lda# 0 stax 0 stz 4 stz 6 rts special3: cmp# 2 bne return jsr preset jsr render return: rts')
a('act: lda 54 cmp# 102 bcs transpose cmp# 101 beq paste lda 26 tax ldy# 0 copying: ldax 0 stay 1024 inx inx iny iny cpy# 64 bne copying inc 28 rts paste: lda 28 beq return ldx 26 ldy# 0 pasting: lday 1024 stax 0 inx inx iny iny cpy# 64 bne pasting rts')
a('transpose: ldx 26 ldy# 16 each: ldax 0 and# 255 beq next lda 54 cmp# 104 beq erase cmp# 103 beq lower ldax 0 and# 255 cmp# 60 bcs next clc adc# 12 bra put lower: ldax 0 and# 255 cmp# 13 bcc next sec sbc# 12 bra put erase: lda# 0 stax 0 bra next put: sep 32 stax 0 rep 32 next: inx inx inx inx dey bne each rts')
a('preset: ldx 24 lda 2 cmp# 4 bcs drumreset ldax 2 asl asl asl tay ldx 24')
for(let j=0;j<4;j++)a('lday presets+'+2*j+' stax '+(4+2*j))
a('rts drumreset: lda# 3 stax 4 stax 6 stax 10 lda# 0 stax 8 rts')
// offsets >200 for note, 190 tempo
a('clampRow: lda 4 cmp# 1 bne rowOk lda 2 cmp# 4 bcc rowOk lda 6 cmp# 3 bcc rowOk dec 6 rowOk: rts rowCount: cpx# 2 bne usualRows lda 2 cmp# 4 bcc usualRows lda# 3 rts usualRows: ldax rows rts')
a('field: lda 4 asl asl asl asl clc adc 6 adc 6 tay lday offsets sta 54 lday maxima sta 56 cpy# 34 bne maxok lda 2 cmp# 4 bcc maxok lda# 11 sta 56 maxok: lda 54 cmp# 100 bcc normal cmp# 190 beq tempo bcc inert cmp# 204 bcc noteAddr jsr songPtr bra addr noteAddr: sec sbc# 200 clc adc 48 bra addr normal: clc adc 24 bra addr tempo: lda# 10 addr: sta 52 tax ldax 0 and# 255 sta 58 inert: rts')

a('mixerKeys:')
for(let [k,d] of [[512,-1],[256,1],[32,-1],[16,1]])key(k,()=>{move(2,d,8);a('rts')})
a('ldx 24')
key(2048,()=>a('ldax 12 cmp# 15 bcs ceiling incx 12 ceiling: rts'))
key(1024,()=>a('ldax 12 beq floor decx 12 floor: rts'))
key(128,()=>a('ldax 16 eor# 1 stax 16 rts'))
key(32768,()=>{a('ldax 18 pha lda# 0');for(let i=0;i<8;i++)a('sta '+(530+64*i));a('pla bne soloDone lda# 1 stax 18 lda# 0 stax 16 soloDone: rts')})
a('rts')
// 16 scene columns of 8 independent clip references at $500
a('songPtr: cmp# 204 beq lengthPtr cmp# 205 beq slotPtr lda 122 asl asl asl clc adc 2 adc# 1280 rts lengthPtr: lda# 124 rts slotPtr: lda# 122 rts nextSong: lda 124 beq noScene inc 120 lda 120 cmp 124 bcc applyScene stz 120 applyScene: lda# 1 sta 18 lda 120 asl asl asl tay ldx# 512 assign: lday 1280 and# 15 stax 20 iny txa clc adc# 64 tax cpx# 1024 bne assign noScene: rts')
a('shade: phx ldy# 3 shadeLoop: ldax 22 cmp# 13 beq dim cmp# 5 beq dim cmp# 12 bne shadeNext lda# 7 sta 150 bra shadeNext dim: lda 150 sec sbcx 24 bpl shadeSave lda# 0 shadeSave: sta 150 shadeNext: inx inx inx inx dey bne shadeLoop plx rts')
// Re-render a patch into an inactive SPC buffer after sound edits.
a('render: lda 2 cmp# 4 bcc renderSynth rts renderSynth: ldx 24 ldax 6 sta 150 ldax 4 sta 152 jsr shade ldax 0 asl asl asl asl asl asl sta 126 lda 152 asl asl asl ora 126 ora 150 sta 126 asl asl asl clc adc 126 asl asl clc adc# singleWaves sta 126')
for(let i=0;i<3;i++){
let p=128+4*i
a('ldax '+(22+4*i)+' asl tay lday curvePtrs sta '+p+' ldax '+(24+4*i)+' and# 7')
byte(0xeb)
a('ora '+p+' sta '+p+' lda# 3 sta '+(p+2))
}
a('ldax 44 eor# 4 stax 44 clc adc 2 adc# 192 sta 0x2141 clc adc# 36 stax 46 ldx# 0 renderBlock: lda# 8 sta 142 jsr loadByte jsr putByte renderByte: jsr loadByte phx')
for(let p of [128,132,136]){a('and# 255 tay');byte(0xb7,p)}
a('plx jsr putByte dec 142 bne renderByte cpx# 36 bne renderBlock rts loadByte: txa clc adc 126 phx tax')
byte(0xbf,0,0,0)
a('plx rts putByte: pha txa sep 32 sta 0x2143 rep 32 pla jsr write inx rts')
label('curvePtrs');for(let i=0;i<=16;i++)word(0xc000+Math.max(0,curves.indexOf(i))*2048)
// audio. 60.1 frames/sec, sixteenth-note phase
a('audition: lda 18 beq leavePreview lda 178 beq noTail stz 178 jsr silence noTail: lda 12 bne leavePreview lda 4 cmp# 1 bne leavePreview lda 18 and# 16384 beq leavePreview lda# 36 sta 178 leavePreview: rts')
a('silence: ldx# 512 quiet: lda# 0 stax 34 txa clc adc# 64 tax cpx# 1024 bne quiet')
dsp(92,'lda# 255');a('rts audio: lda 12 bne running lda 178 beq halted dec 178 bne running jmp silence halted: rts running: stz 60 stz 62 stz 64 stz 66 stz 68 stz 70 lda# 1 sta 72 lda 178 beq clockRun cmp# 35 bne voiceStart inc 60 bra voiceStart clockRun: lda 14 clc adc 10 cmp 156 bcc nobeat sec sbc 156 inc 60 pha inc 16 lda 16 and# 15 sta 16 bne noSong jsr nextSong noSong: pla nobeat: sta 14 voiceStart:')
for(let i=0;i<8;i++)a((i?'ora ':'lda ')+(530+64*i))
a('sta 74 ldx# 512 voice: stx 76 lda 178 beq liveMix cpxfix 24 bne cut lda 60 bne playPreview jmp sustain playPreview: ldy 48 bra currentNote liveMix: ldax 16 bne cut lda 74 beq allowed ldax 18 bne allowed cut: jmp off allowed: lda 60 beq sustain jsr ptr lda 16 asl asl clc adc 26 tay currentNote: lday 0 and# 255 bne onset ldax 34 beq empty decx 34 bra sustain empty: jmp off onset: asl sta 78 lday 1 and# 255 stax 48 lday 2 and# 255 stax 40 lday 3 and# 255 stax 34 lda# 0 stax 36 lda 72 ora 62 sta 62 ldy 78 cpx# 768 bcs drumNote lday pitch ldyX 48 beq keepPitch lsr bra keepPitch drumNote: lday drumPitch keepPitch: stax 38 sustain: ldax 34 bne audible jmp off audible: ldax 38 sta 80 ldax 14 sta 82 ldax 4 sta 84 ldax 6 sta 86 ldax 36 sta 88 incx 36')
// scale volumes, attack + decay
a('ldax 40 sta 0x4202 ldax 12 sep 32 sta 0x4203 rep 32 nop nop nop lda 0x4216 lsr lsr sta 90 ldax 8 asl asl asl asl asl sta 144 lda 88 cmp# 32 bcs full clc adc 144 tay lday ramps and# 255 jsr scale full: ldax 8 asl sta 146 ldax 10 asl asl clc adc 146 sta 146 lda 88 sec sbc 146 bcc envdone cmp# 16 bcc tail lda# 15 tail: eor# 15 clc adc# 17 jsr scale envdone:')
for(let j of [22,26,30])a('ldax '+j+' beq nofx'+j+' asl tay ldax '+(j+2)+' sta 92 jsr dispatch nofx'+j+':')
a('cpx# 768 bcs drum ldax 48 beq rawSrc ldax 0 asl tay lday chordBase clc adcx 48 bra src rawSrc: ldax 46 bra src drum: ldax 0 asl asl sta 94 asl clc adc 94 adcx 2 adc# 192 sta 96 lda 84 sec sbc# 3 asl asl asl asl asl asl clc adc 80 sta 80 lda 86 asl clc adc# 5 sta 0x4202 sep 32 lda 90 sta 0x4203 rep 32 nop nop nop lda 0x4216 lsr lsr lsr lsr sta 90 lda 96 src: sta 96')
a('ldax 40 beq zeroVoice ldax 12 bne nonzero zeroVoice: stz 90 nonzero: lda 90 cmp# 64 bcc volumesOk lda# 63 sta 90 volumesOk:')
// pan multipliers
a('lda 90 sta 0x4202 lda# 16 sec sbc 82 sep 32 sta 0x4203 rep 32 nop nop nop lda 0x4216 lsr lsr lsr sta 98 lda 82 sep 32 sta 0x4203 rep 32 nop nop nop lda 0x4216 lsr lsr lsr sta 100')
for(let [n,v] of [[0,'lda 98'],[1,'lda 100'],[2,'lda 80'],[3,'lda 81'],[4,'lda 96'],[5,'lda# 0'],[7,'lda# 127']]){
if(n==4)a('lda 72 and 62 beq skipSrc')
a('lda 68 ora# '+n+' sta 0x2141 '+v+' jsr write')
}
a('skipSrc: jmp advance off: lda 64 ora 72 sta 64 lda# 0 stax 34 advance: lda 68 clc adc# 16 sta 68 lda 72 asl sta 72 txa clc adc# 64 tax cpx# 1024 beq commit jmp voice commit:')
dsp(77,'lda 66');dsp(92,'lda 64');dsp(76,'lda 62')
a('rts dispatch: phx tya tax');byte(0x7c);fix.push([pc,'fxjump']);word(0)
let echo='lda 66 ora 72 sta 66 ', mod='lda 22 and# 8 beq ',raise='lda 80 clc adc 92 sta 80 ',atten='lda 90 sec sbc 92 bpl absok lda# 0 absok: sta 90 '
let fx=['OFF','ECHO','DELAY','REVERB','CRUSH','DUB','DE-ESS','NOISE','SPACER','WIDER','TAPE','PHASER','DISTORT','FILTER','COMP','CHORUS','TUBE']
;['',echo+'jmp damp','lda 92 clc adc# 1 cmp 88 bne out2 lda 72 ora 62 sta 62 out2: '+atten,echo+'lda 90 lsr clc adc 92 sta 90','lda 92 asl tay lda 80 andy masks sta 80 lda 90 and# 56 sta 90',echo+mod+'out5 '+raise+'out5: jmp dark','lda 80 cmp# 1000 bcc out6 jmp damp out6:','lda 22 asl asl eor 88 and 92 asl asl asl clc adc 80 sta 80',echo+'lda 22 and# 16 beq sideA lda# 8 sec sbc 92 bra sideB sideA: lda# 8 clc adc 92 sideB: sta 82 ','lda 82 cmp# 8 bcc left lda# 9 clc adc 92 sta 82 bra out9 left: lda# 7 sec sbc 92 sta 82 out9:',mod+'out10 lda 80 sec sbc 92 sta 80 out10:','lda 22 lsr lsr and# 7 eor 92 and# 7 sta 86 asl asl clc adc 80 sta 80','lda 92 asl asl clc adc 90 sta 90 lda# 7 sta 86','dark: lda 86 sec sbc 92 bpl valid lda# 0 valid: sta 86 lda 92 asl asl asl sta 148 lda 80 sec sbc 148 sta 80','lda 92 asl clc adc# 28 cmp 90 bcs out14 sta 90 out14:',mod+'out15 '+raise+'out15: '+echo,'lda 90 lsr clc adc 92 adc# 8 sta 90 inc 84'].forEach((s,i)=>{label('fx'+i);a(s.replace('andyfix','lsr lsr lsr lsr asl asl asl asl')+' plx rts')})
a('damp: '+atten.replaceAll('absok','dampok')+' plx rts')
label('fxjump');fx.forEach((_,i)=>word(labels['fx'+i]))


let pages=[[],['NOTE','VELOCITY','LENGTH','CHORD'],['ENGINE','PRESET','SHAPE','BRIGHT','ATTACK','DECAY'],['1  EFFECT','   DEPTH','2  EFFECT','   DEPTH','3  EFFECT','   DEPTH'],['VOLUME','PAN','MUTE','SOLO','BPM'],['PATTERN','COPY','PASTE','OCTAVE +','OCTAVE -','CLEAR'],['SONG LEN','EDIT SLOT','CLIP']]
let offsets=[[],[200,202,203,201],[0,2,4,6,8,10],[22,24,26,28,30,32],[12,14,16,18,190],[20,100,101,102,103,104],[204,205,206]]
let maxima=[[],[71,15,16,count],[2,39,7,7,7,7],[16,7,16,7,16,7],[15,16,1,1,240],[15],[16,15,15]]
// static screens plus per-frame overlays
function tile(x,y){return 2048+64*y+2*x}
let titles=['SEQUENCE','NOTE EDIT','SOUND','FX CHAIN','MIXER','PATTERNS','SONG','FADERS']
let base=98304
for(let p=0;p<8;p++){
function print(x,y,s,c=0){for(let ch of s){if(x>=32)throw Error(s);rom.writeUInt16LE(ch.charCodeAt(0)+c*1024,base+2048*p+y*64+x++*2)}}
for(let y=0;y<32;y++)print(0,y,' '.repeat(32))
print(1,1,'MINT/16',1);print(8,1,String.fromCharCode(165),2);print(9,1,String.fromCharCode(165),3);print(11,1,titles[p],2);print(25,1,'   BPM',3)
print(1,3,'TR    PAT     STEP        ',4);print(26,3,'STOP',2)
for(let y of [5,23])print(1,y,'_'.repeat(30),5)
if(p==7){
for(let i=0;i<8;i++)print(i*4+1,6,(i<4?'S':'D')+(i%4+1),i<4?1:2)
print(1,24,'<> TR  ^~ VOL  A MUTE  B SOLO',1)
print(1,26,'L/R TR  SEL NEXT   START RUN',3)
continue
}
if(!p){
print(1,6,'  SOUND    123456789ABCDEF0',4)
for(let i=0;i<8;i++){print(1,8+i*2,''+(i+1),i<4?1:2);for(let g=0;g<4;g++)print(12+4*g,8+i*2,'....',g%2?5:4)}
}else{
pages[p].forEach((v,i)=>{if(p!=1||i!=3)print(4,8+i*2,v,i%2?0:1)})
if(p==6){print(4,15,'LEN 0 = MANUAL LOOP',4);print(4,17,'EDIT',3);print(16,17,'LIVE',1);print(3,19,'TR  1  2  3  4  5  6  7  8',2)}if(p==5){print(17,18,'A TO ERASE',2);print(4,21,'APPLIES TO CURRENT CLIP',4)}
if(p==1)print(3,21,'Y PREVIEW WHEN STOPPED',4)
if(p==4)print(4,20,'PAN  0 L   8 C   16 R',4)
if(p==3)print(4,21,'X  SWAP WITH NEIGHBOUR',4)
}
print(1,24,['A HIT  B EDIT  X MUTE  Y SOLO','<> VALUE   X DELETE   B GRID','<> VALUE   X RESET    B GRID','<> VALUE   X SWAP     B GRID','<> VALUE              B GRID','<> PATTERN   A DO     B GRID','<> CHANGE             B GRID'][p],1)
print(1,26,'L/R TR  SEL NEXT   START RUN'.slice(0,31),3)
}
a('draw: lda 4');a('asl '.repeat(11)+'tax ldy# 0 background:')
for(let j=0;j<16;j+=2){byte(0xbf,j,128,3);a('stay '+(2048+j))}
a('txa clc adc# 16 tax tya clc adc# 16 tay cpy# 1792 beq overlays jmp background overlays:')
function num(x,y,v){a(v+' ldy# '+tile(x,y)+' jsr number')}
function str(x,y,v,table,len=12){a(v+' jsr times24 clc adc# '+table+' tax ldy# '+tile(x,y)+' lda# '+len+' jsr string')}
num(24,1,'lda 10');num(3,3,'lda 2 clc adc# 1');num(10,3,'ldx 24 ldax 20 clc adc# 1');num(19,3,'lda 8 clc adc# 1')
cond('lda 12 beq',()=>{for(let i=0;i<4;i++)set(tile(26+i,3),1024+'PLAY'.charCodeAt(i))})
a('lda 4 bne menuJump jmp grid menuJump: cmp# 7 bne regularPage jmp faders regularPage: lda 6 asl asl asl asl asl asl asl clc adc# '+tile(2,8)+' tax lda# 2110 stax 0 jsr meters lda 4 asl tax jsr rowCount sta 102 stz 104 fieldrow: lda 4 asl asl asl asl clc adc 104 adc 104 tay lday offsets cmp# 100 bcc getTrack cmp# 190 beq getTempo bcc skipNum cmp# 204 bcc viewnote jsr songPtr bra getData viewnote: sec sbc# 200 clc adc 48 bra getData getTempo: lda# 10 bra getData getTrack: clc adc 24 getData: tax ldax 0 and# 255 pha lda 104 asl asl asl asl asl asl asl clc adc# '+tile(17,8)+' tay pla jsr number skipNum: inc 104 lda 104 cmp 102 bne fieldrow')
a('lda 4 cmp# 2 beq soundpage jmp other soundpage: lda 2 cmp# 4 bcs kit')
str(17,8,'ldx 24 ldax 0','types');str(17,10,'ldx 24 ldax 2','names')
a('ldx 24 ldax 0 clc adc# 3');a('jsr times24 clc adc# types tax ldy# '+tile(4,12)+' lda# 11 jsr string rts kit:')
str(17,8,'ldx 24 ldax 0','kits');str(17,10,'ldx 24 ldax 2','drums')
str(4,12,'lda# 6','types',11);str(4,14,'lda# 7','types',11)
a('rts other: cmp# 3 bne notfx')
for(let i=0;i<3;i++)str(17,8+4*i,'ldx 24 ldax '+(22+i*4),'effects')
a('rts notfx: cmp# 1 beq editNoteView jmp notnote editNoteView:')
str(17,8,'ldx 48 ldax 0 and# 255','notes')
a('lda 2 cmp# 4 bcc chordScreen rts chordScreen:')
for(let [i,c] of [...'CHORD'].entries())set(tile(4+i,14),c.charCodeAt(0))
str(17,14,'ldx 48 ldax 1 and# 255','chordNames')
a('ldx 48 ldax 0 and# 255 beq tonesDone sta 172 ldax 1 and# 255 asl asl asl asl sta 174 lda# '+tile(3,17)+' sta 176 toneLoop: ldx 174 ldax intervals cmp# 255 beq tonesDone clc adc 172 clc adc# 12 jsr times24 clc adc# toneNames tax ldy 176 lda# 3 jsr string inc 174 inc 174 lda 176 clc adc# 8 sta 176 bra toneLoop tonesDone:')
a('rts notnote: cmp# 6 bne opsPage jsr songView rts opsPage: cmp# 5 bne finish')
num(17,8,'ldx 24 ldax 20 clc adc# 1')
cond('lda 28 beq',()=>set(tile(17,10),1024+42))
a('finish: rts songView:')
num(17,10,'lda 122 clc adc# 1')
num(17,12,'lda 122 asl asl asl clc adc 2 tax ldax 1280 and# 15 clc adc# 1')
num(10,17,'lda 122 clc adc# 1');cond('lda 12 beq',()=>cond('lda 124 beq',()=>num(22,17,'lda 120 clc adc# 1')))
for(let i=0;i<8;i++){num(5+i*3,20,'lda 122 asl asl asl tax ldax '+(1280+i)+' and# 15 clc adc# 1');set(tile(5+i*3,20),32)}
a('rts')
a('faders: ldx# 512 ldy# 0 strip: stx 164 sty 166 ldax 12 sta 168 lda# 1191 cpx# 768 bcc mint lda# 2215 mint: sta 170 cpxfix 24 bne dimStrip lda# 3239 sta 170 lda# 3238 stay '+tile(0,6)+' stay '+tile(3,6)+' dimStrip: ldax 16 beq stripOn lda# 4263 sta 170 stripOn:')
// 15 stereo-width segments
for(let j=0;j<15;j++){let t=tile(1,21-j);a('lda 168 cmp# '+(j+1)+' bcc dark'+j+' lda 170 bra lit'+j+' dark'+j+': lda# 5287 lit'+j+': stay '+t+' stay '+(t+2))}
a('lda 168 cmp# 10 bcc singleDigit lda# 49 stay '+tile(1,22)+' lda 168 sec sbc# 10 bra ones singleDigit: lda# 48 stay '+tile(1,22)+' lda 168 ones: clc adc# 48 stay '+tile(2,22)+' ldax 16 beq noM lda# 2125 stay '+tile(1,5)+' noM: ldax 18 beq noS lda# 3155 stay '+tile(2,5)+' noS: tya clc adc# 8 tay txa clc adc# 64 tax cpx# 1024 beq mixerDone jmp strip mixerDone: rts')
a('grid: ldx# 512 lda# '+tile(3,8)+' sta 106 gridrow: stx 108 ldax 0 cpx# 768 bcc synthIcon clc adc# 3 synthIcon: clc adc# 1152 ldy 106 stay 0 iny iny sty 110 ldax 2 jsr times24 cpx# 768 bcc synname clc adc# drums bra donename synname: clc adc# names donename: tax ldy 110 lda# 7 jsr string ldx 108 jsr ptr ldy 106 ldax 16 beq unmuted lda# 2125 stay 50 unmuted: ldax 18 beq unsolo lda# 3155 stay 52 unsolo: lda# 1184 cpx# 768 bcc color clc adc# 1024 color: sta 112 ldx 26')
for(let i=0;i<16;i++)a('ldax '+(i*4)+' beq empty'+i+' cmp# 256 bcc one'+i+' lda 108 cmp# 768 bcs one'+i+' lda# 1192 bra mark'+i+' one'+i+': lda 112 mark'+i+': stay '+(18+2*i)+' empty'+i+':')
a('ldx 108 cpxfix 24 bne rowend lda 8 asl clc adc 106 tay ldx 48 ldax 0 beq cursor cmp# 256 bcc singleCell lda 2 cmp# 4 bcs singleCell lda# 3240 bra paint singleCell: lda# 3234 bra paint cursor: lda# 3233 paint: stay 18 rowend: lda 106 clc adc# 128 sta 106 lda 108 clc adc# 64 tax cpx# 1024 beq head jmp gridrow head: lda 12 beq noPlayhead lda 16 asl tax lda# 3235 stax '+tile(12,7)+' noPlayhead: rts')
a('number: ldx# 48 hundreds: cmp# 100 bcc tens sec sbc# 100 inx bra hundreds tens: pha txa stay 0 pla ldx# 48 ten: cmp# 10 bcc units sec sbc# 10 inx bra ten units: clc adc# 48 stay 4 txa stay 2 rts times24: asl asl asl sta 114 asl clc adc 114 rts string: sta 116 chars: ldax 0 stay 0 inx inx iny iny dec 116 bne chars rts')


a('scale: sta 0x4202 sep 32 lda 90 sta 0x4203 rep 32 nop nop nop lda 0x4216 lsr lsr lsr lsr lsr sta 90 rts');label('ramps');for(let i=0;i<8;i++)for(let j=0;j<32;j++)byte(Math.min(32,Math.round((j+1)*32/(2*i+1))));label('masks');for(let i=0;i<8;i++)word(65535<<(i+1));a('meters: ldx 24 lda 4 cmp# 2 bne fxMeters')
function bar(y,s){a(s+' ldy# '+tile(22,y)+' jsr bar')}
for(let i=0;i<4;i++)bar(12+i*2,'ldax '+(4+2*i))
a('rts fxMeters: cmp# 3 bne mixMeters')
for(let i=0;i<3;i++)bar(10+i*4,'ldax '+(24+4*i))
a('rts mixMeters: cmp# 4 bne noteMeters')
bar(8,'ldax 12 lsr');bar(10,'ldax 14 lsr')
a('rts noteMeters: cmp# 1 bne meterEnd ldx 48')
bar(10,'ldax 2 and# 255 lsr');bar(12,'ldax 3 and# 255 lsr')
a('meterEnd: rts bar: sta 154 phx ldx# 0 barLoop: lda# 5284 cpxfix 154 bcs barEmpty lda# 1188 barEmpty: stay 0 iny iny inx cpx# 8 bne barLoop plx rts')
label('chordBase');[0,1,2].forEach(t=>word(t*count-1));label('rows');pages.forEach(p=>word(p.length))
for(let [n,t] of [['offsets',offsets],['maxima',maxima]]){label(n);for(let p of t)for(let i=0;i<8;i++)word(p[i]||0)}
let names='BASS SUB|BASS ACID|BASS REED|BASS RUBBER|BRASS SUN|BRASS ICE|BRASS POP|BRASS MUTED|STRINGS|STRINGS AIR|STRINGS LOW|STRINGS PWM|KEYS SOFT|KEYS GLASS|KEYS EP|KEYS DUST|HORN GOLD|HORN MIST|HORN DARK|HORN SOLO|PAD DAWN|PAD LUNA|PAD RAIN|PAD CHILL|LEAD NEON|LEAD SAW|LEAD SYNC|LEAD LASER|PLUCK|PLUCK HARP|PLUCK WOOD|PLUCK BELL|ORGAN|ORGAN JAZZ|ORGAN ROCK|ORGAN PIPE|BELL STAR|BELL ZEN|BELL TINE|BELL WIND'.split('|')
label('presets');for(let i=0;i<40;i++){let g=i>>2;[([0,2,1,0,2,3,1,4,0,5][g]+i%4)%8,([0,4,3,1,2,0,4,2,1,3][g]+i%4)%8,[0,1,4,0,2,6,0,0,1,0][g],[2,4,7,3,5,7,6,1,7,4][g]].forEach(word)}
label('intervals');for(let c of chords)for(let i=0;i<8;i++)word(c[3][i]??255)
let toneNames=arr(108,i=>'C C#D D#E F F#G G#A A#B '.slice(i%12*2,i%12*2+2)+(i<12?'-':(i/12|0)-1))
for(let [n,list] of Object.entries({names,chordNames:chords.map(c=>c[0]),toneNames,types:['SUBTRACT','FM','ADDITIVE','PULSE','FM RATIO','PARTIALS','TUNE','LEVEL'],kits:['707','808','909'],drums,effects:fx,notes:arr(72,i=>i?'C C#D D#E F F#G G#A A#B '.slice(i%12*2,i%12*2+2)+(i/12|0):'REST')})){
label(n);list.forEach((v,i)=>{if(n=='effects')v=String.fromCharCode(136+i)+' '+v;if(n=='kits'||n=='types'&&i<3)v=String.fromCharCode(128+i+(n=='kits'?3:0))+' '+v;for(let ch of v.padEnd(12).slice(0,12))word(ch.charCodeAt(0)+1024)})}
for(let n of ['pitch','drumPitch']){label(n);for(let i=0;i<72;i++)word(Math.round((n=='pitch'?1072:1024)*2**((i-36)/12)))}
label('palette')
for(let col of [0xffeff8,0x68f7dc,0xff87ac,0xffdb88,0x969cc4,0x505479,0xb7a3ff,0xffffff])for(let c of [0x171831,col,0x302e52,0xffe6be])word((c>>19)+(c>>11&31)*32+(c>>3&31)*1024)
let glyph={}
function glyphs(chars,data){data.split(' ').forEach((v,i)=>glyph[chars.charCodeAt(i)]=v.match(/../g).map(x=>parseInt(x,16)*4))}
glyphs('ABCDEFGHIJKLMNOPQRSTUVWXYZ','0e11111f111111 1e11111e11111e 0f10101010100f 1e11111111111e 1f10101e10101f 1f10101e101010 0f10101311110f 1111111f111111 0e04040404040e 0702020212120c 11121418141211 1010101010101f 111b1515111111 11191513111111 0e11111111110e 1e11111e101010 0e11111115120d 1e11111e141211 0f10100e01011e 1f040404040404 1111111111110e 11111111110a04 1111111515150a 11110a040a1111 11110a04040404 1f01020408101f')
glyphs('0123456789./_<>+-#*','0e11131519110e 040c040404040e 0e11010204081f 1e01010e01011e 02060a121f0202 1f10101e01011e 0e10101e11110e 1f010204080808 0e11110e11110e 0e11110f01010e 00000000000606 01010204081010 00000000001f00 02040810080402 08040201020408 0004041f040400 0000001f000000 0a0a1f0a1f0a0a 00150e1f0e1500')
;['02060a1222427e','00669999660000','00102424666e7e','7e42007e42427e','3c425a5a42423c','7e425a5a027e00'].forEach((v,i)=>glyph[128+i]=v.match(/../g).map(x=>parseInt(x,16)))
;['3c42819981423c','10482412244810','3844909c804438','88552288552288','00666600666600','78444c44587000','7e40380438027e','24924924924924','81422418244281','18245a995a2418','7e425a427e2400','3c4291a581423c','08182a4c881800','7e3c1818181800','18427e007e4218','245a81815a2400','1842425a423c18'].forEach((v,i)=>glyph[136+i]=v.match(/../g).map(x=>parseInt(x,16)))
glyph[168]=[126,126,0,126,126,0,126,126];glyph[126]=[0,195,102,60,24];glyph[94]=[0,24,60,102,195];glyph[167]=[0,126,126,126,126,126,126];glyph[166]=[0,126,60,24];glyph[165]=[7,14,28,56,112,224,192];glyph[164]=[0,0,126,126,126,126];glyph[163]=[126,60,24];glyph[160]=[0,126,126,126,126,126,126];glyph[161]=[255,129,129,129,129,129,129,255];glyph[162]=[255,129,189,189,189,189,129,255]
label('tiles');for(let i=0;i<256;i++)for(let y=0;y<8;y++)byte(i==95&&y==5?255:glyph[i]?.[y]||0,0)
label('singleWaves');byte(...singleWaves);console.log(pc.toString(16))
if(pc>65472)throw Error('overflow')
for(let [at,v,b] of fix){
let [l,o]=v.split('+'),addr=labels[l]+Number(o||0);if(!addr)throw Error(v)
if(b){let d=addr-at-1;if(d>127||d< -128)throw Error(v+' '+d);rom[at-32768]=d&255}
else rom.writeUInt16LE(addr,at-32768)}
pc=65472;byte(...Buffer.from('MINT 16 RHYTHM LAB   '),32,0,7,0,1,0,0);word(65535);word(0)
pc=65504;while(pc<65536)word(32768)
let sum=rom.reduce((s,v)=>s+v,0)&65535;pc=65500;word(sum^65535);word(sum)
fs.writeFileSync('Mint16.sfc',rom)























