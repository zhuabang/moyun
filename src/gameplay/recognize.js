// Local shape suggestions. Rasterize glyphs on demand, with no stroke-order or timing data.
import parts from '../data/characters.json' with {type:'json'}
import { spirits } from '../systems/summonEngine.js'

const alphabet=new Set([...Object.keys(parts),...spirits.flatMap(s=>[...s.keywords,...s.radicals]),...'天地人月日星風雲雨心光愛一二三大王田口'])
let samples
function features(draw) {
  const c=document.createElement('canvas')
  c.width=c.height=64
  const ctx=c.getContext('2d',{willReadFrequently:true})
  draw(ctx)
  const pixels=ctx.getImageData(0,0,64,64).data
  let l=64,r=0,t=64,b=0
  const points=[]
  for(let i=0;i<4096;i++)if(pixels[4*i+3]>65){
    const x=i%64,y=i>>6
    l=Math.min(x,l);r=Math.max(x,r);t=Math.min(y,t);b=Math.max(y,b)
    points.push([x,y])
  }
  const bins=new Float32Array(144)
  const size=Math.max(1,r-l,b-t)
  for(const [x,y] of points){
    const a=Math.round(5.5+(x-(l+r)/2)*10/size),d=Math.round(5.5+(y-(t+b)/2)*10/size)
    bins[d*12+a]++
  }
  const norm=Math.hypot(...bins)||1
  return bins.map(x=>x/norm)
}
export function suggest(strokes) {
  if(!strokes.length)return []
  samples??=[...alphabet].map(char=>[char,features(c=>{
    c.font='54px sans-serif';c.fillText(char,4,51)
  })])
  const input=features(c=>{
    c.lineWidth=3
    c.lineCap='round'
    for(const stroke of strokes){
      c.beginPath()
      for(const p of stroke)c.lineTo(p.x*64,p.y*64)
      c.stroke()
    }
  })
  return samples.map(([char,f])=>[char,f.reduce((n,x,i)=>n+x*input[i],0)])
    .sort((a,b)=>b[1]-a[1]).slice(0,5).map(([char])=>char)
}
