{
 const opts={id:'atoll',icons:[[.53,.6,.044,1,.06,.086]],options:{anchor:2},speed:1,paused:true}
 configure(opts)
 const e=glCache.get(wall).engine
 if(e.progress!==1)throw Error('still view')
 configure({...opts,paused:false})
 if(e.progress!==0)throw Error('first visible frame')
 tick=1;draw(tick)
 const mid=e.progress
 if(!(mid>0&&mid<1))throw Error('partial growth')
 configure(opts);configure({...opts,paused:false})
 if(e.progress!==mid)throw Error('resume jumped')
 tick=4;draw(tick)
 if(e.progress!==1)throw Error('growth completion')
 replayDesktop()
 if(e.progress!==0||e.distance(.53*900*wall.width/wall.height,540)<0)throw Error('replay')
 configure({...opts,paused:false,options:{anchor:2,growth:0}})
 if(e.progress!==1)throw Error('instant appearance')
}
