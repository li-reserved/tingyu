{
 const conf={id:'metro',options:{},scale:2,paused:true,icons:[],quality:0}
 configure(conf)
 if(wall.width!==innerWidth*2||wall.height!==innerHeight*2)throw Error('Retina backing scale')
 if(!draw.layered||document.getElementById('terrain').width!==wall.width)throw Error('background mismatch')
 configure({...conf,scale:3,quality:1})
 if(wall.width*wall.height>3704000||wall.width*wall.height<3696000)throw Error('balanced budget')
 configure({...conf,eco:true})
 if(wall.width*wall.height>1403000)throw Error('eco budget')
 configure({...conf,id:'forest',quality:2})
 if(document.querySelectorAll('#terrain').length!==1)throw Error('duplicate layers')
}
