import { paint } from '../scenes/painting.js'

const cache=new Map()
export function portrait(s) {
  if(cache.has(s.id))return cache.get(s.id)
  const [accent,light]=s.palette,ink='#112429',gold='#e8c574',ivory='#fff4d9'
  const texture=paint((c,path,oval)=>{
    const stroke=(d,fill=ink,width=4)=>path(d,fill,ink,width)
    const line=(d,color=gold,w=3)=>path(d,null,color,w)
    const eye=(x,y,r=10)=>{
      oval(x,y,r+3,r+2,ink)
      oval(x+1,y,r,r,light)
      oval(x+2,y,r*.56,r*.75,ink)
      oval(x-2,y-3,2.8,2.8,'white')
    }
    c.lineJoin='round'
    oval(130,225,86,8,'#203e3733')
    switch(s.baseId??s.id) {
      case 'sparrow':case 'roc': {
        const big=s.id==='roc'
        stroke('M111 140Q35 134 9 44L44 64 33 22 125 110 202 18 197 65 244 34Q233 121 160 151Z',big?ink:accent)
        for(let i=0;i<4;i++)line('M114 141Q'+(36+i*12)+' 91 '+(21+i*9)+' '+(65+i*11),ivory,4)
        stroke('M80 166L14 224 68 214 49 238 132 186Z',accent)
        oval(132,140,74,68,ink)
        oval(147,156,49,43,ivory)
        stroke('M112 107Q73 86 75 40L123 63 108 17 147 53Q210 37 212 104L235 119 201 135 158 134 132 149Z')
        stroke('M202 106L244 121 214 144 212 128 194 126Z',gold)
        stroke('M80 118Q57 167 15 168Q97 197 133 130Z',accent)
        line('M33 168L107 138 M66 168L105 151 M91 58L133 81')
        eye(178,95,13)
        if(big)line('M144 73L194 94',accent,9)
        oval(155,161,14,14,accent)
        line('M144 165H166M155 166V174',ink)
        break
      }
      case 'carp':
        for(let i=0;i<3;i++) {
          c.beginPath();c.ellipse(137,212,66+i*25,5+i*7,0,0,7)
          c.strokeStyle=i===1?accent:light;c.lineWidth=3;c.stroke()
        }
        stroke('M92 95Q29 86 13 24Q0 103 38 127Q5 176 25 207Q45 153 105 146Z',accent)
        stroke('M79 85Q97 15 156 36L150 52 202 41 185 98Z',light)
        oval(149,122,90,73,ink)
        stroke('M80 144Q149 204 228 138Q196 216 116 184Z',accent)
        stroke('M136 122Q115 171 61 164L77 147 46 151Q63 116 136 122Z',light)
        line('M130 87Q82 68 65 116M145 67Q185 48 215 85M127 136L83 149')
        eye(195,105,16)
        line('M213 136Q252 116 246 164',gold,4)
        break
      case 'deer':case 'dog': {
        const deer=(s.baseId??s.id)==='deer'
        stroke(deer?'M94 144Q33 147 34 92Q79 100 94 144Z':'M105 153Q-8 167 23 62L39 86Q32 58 60 31Q38 96 95 95L86 79Q126 111 105 153Z',accent)
        if(!deer)line('M98 142Q40 142 48 87Q55 116 83 109',light,10)
        stroke('M68 148L52 221H76L96 177 138 174 153 219H179L172 142Z')
        oval(119,149,67,46,ink)
        oval(117,146,62,39,deer?ivory:ink)
        if(deer) {
          for(const x of [116,191]){
            line('M'+x+' 90l-10 -70m7 45l-26 -21m26 2l10 -26',ink,9)
            oval(x-22,35,9,20,accent,-.84)
            oval(x+3,24,6,13,light,.65)
          }
          for(let i=0;i<5;i++)oval(72+i*8,142-i%2*10,4,5,accent)
        }
        stroke('M113 88L73 55Q119 47 145 77L197 69 222 44 215 100Q245 158 168 167Q93 152 113 88Z',deer?ivory:ink,7)
        if(!deer)stroke('M117 107L96 27 156 74 M178 76L219 26 210 112',accent)
        oval(181,138,31,18,ivory)
        oval(189,129,10,6,ink)
        eye(147,110);eye(207,106,8)
        line('M134 161Q162 182 187 158',accent,8)
        oval(161,176,7,8,gold)
        break
      }
      default:
        for(const x of [63,188]){
          oval(x,68,32,33,ink)
          oval(x,68,18,18,accent)
          oval(x,179,38,48,ink)
        }
        oval(128,157,79,67,ink)
        stroke('M45 164L63 122 120 158 196 117 214 165 125 211Z',accent)
        line('M74 164L106 185 130 167 151 182 184 162',light,6)
        oval(127,100,88,67,ink)
        oval(128,131,41,23,'#f5d7a3')
        oval(128,121,16,10,ink)
        line('M93 57V78H162V57M127 45V78',light,6)
        eye(81,103);eye(170,103)
        if(s.id==='yak')stroke('M121 126L136 9 161 122Z',ivory)
    }
    line('M29 193Q55 235 111 231 M192 218Q228 208 239 163',gold,2)
  })
  const art={texture,src:texture.image.toDataURL()}
  cache.set(s.id,art)
  return art
}
export function icon(s) {
  return '<img class="beast" alt="'+s.name+'" src="'+portrait(s).src+'">'
}
