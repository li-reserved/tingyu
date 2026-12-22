for(const item of catalog){
 let id=item.id,cv=surface(500,280)
 for(let high of [false,true]){
 let opts=Object.fromEntries(effects[id].map(([k,l,v,a,b])=>[k,Array.isArray(a)?(high?a.length-1:0):high?b:a]))
 let render=scene(cv,id,500,280,[[.4,.6,.05],[.44,.66,.05],[.88,.75,.05]],opts)
 render(0);render(38)
 if(cv.getContext('2d').getImageData(1,1,1,1).data[3]!=255)throw Error(id+' missing pixels')
 }
}
selection('atoll');toggleMock();state.screens=2;state.id='atoll';state.paused=true;nav();controls()
for(let i=0;i<5;i++){
 let a=surface(480,260)
 overlay(a,480,260,[[.6,.7,.07]],{layer:i})(3)
 let d=a.getContext('2d').getImageData(0,0,480,260).data
 if(d.some(n=>n>0)!==(i>0))throw Error('incorrect effect '+i)
}
