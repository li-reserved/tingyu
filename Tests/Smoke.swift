import Cocoa
import WebKit
func smoke(_ app:Tingyu) {
    func wait(_ t:Double,_ f:@escaping ()->Void){DispatchQueue.main.asyncAfter(deadline:.now()+t,execute:f)}
    func check(_ ok:Bool,_ what:String){
        print(ok ? "PASS":"FAIL",what)
        if !ok{exit(1)}
    }
    func run(_ web:WKWebView,_ script:String,_ next:@escaping (Any?)->Void){
        web.evaluateJavaScript(script){value,error in
            if let error{print(error);exit(1)}
            next(value)
        }
    }
    func checkPool(){
        // The previous check enabled only the primary wallpaper. Start the game on that display.
        let wallpaper=app.state.id
        let primary=NSScreen.screens[0].visibleFrame
        app.panel.setFrameOrigin(NSPoint(x:primary.minX+10,y:primary.minY+10))
        app.show()
        func resume(){
            app.openGame()
            wait(1.1){
                guard let game=app.game else{exit(11)}
                run(game.web,"""
                    const eight=gameBook.selected==='eight'
                    document.querySelector('#gameModes [data-id=practice]').click()
                    const saved=gameBook.practice.shots===1
                    document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))
                    eight&&saved
                    """){v in
                    check(v as? Bool==true,"restore both games")
                    wait(0.5){
                        check(app.game==nil && app.state.id==wallpaper,"Escape restores desktop")
                        app.restore();exit(0)
                    }
                }
            }
        }
        run(app.ui,"$('gameSwitch').click();!$('poolLive')&&catalog.length===25"){v in
            check(v as? Bool==true,"game leaves the wallpaper library")
            wait(1.1){
                guard let game=app.game,let screen=game.window.screen else{exit(10)}
                check(game.window.isVisible && !app.panel.isVisible && game.window.frame==screen.frame && game.web.frame.size==screen.visibleFrame.size,"desktop bounds, Dock and menu")
                check(game.window.canBecomeKey && !game.window.ignoresMouseEvents,"interactive desktop")
                guard let wall=app.walls.first(where:{$0.displayKey==game.displayKey})?.web else{exit(12)}
                run(wall,"config.paused"){v in check(v as? Bool==true,"covered wallpaper suspended")}
                run(game.web,"""
                    document.dispatchEvent(new KeyboardEvent('keydown',{code:'Space',bubbles:true}))
                    document.getElementById('poolLive').width>400
                    """){v in
                    check(v as? Bool==true,"independent game surface")
                    wait(0.35){
                        run(game.web,"""
                            document.dispatchEvent(new KeyboardEvent('keyup',{code:'Space',bubbles:true}))
                            document.querySelector('#gameModes [data-id=eight]').click()
                            gameBook.practice.shots===1 && gameBook.selected==='eight'
                            """){v in
                            check(v as? Bool==true,"settle stroke on switch")
                            wait(1.1){
                                check(app.ui==nil && app.state.arcade?.contains("practice")==true,"library released and game saved")
                                let other=NSWindow(contentRect:NSRect(x:120,y:120,width:200,height:90),styleMask:.titled,backing:.buffered,defer:false)
                                other.isReleasedWhenClosed=false
                                other.makeKeyAndOrderFront(nil)
                                check(game.window.level.rawValue==Int(CGWindowLevelForKey(.desktopIconWindow))+1,"unfocused table moves behind other apps")
                                other.close()
                                app.openGame()
                                wait(0.4){
                                    check(game.window.level == .normal && game.window.isKeyWindow,"resume desktop game from menu")
                                    game.web.evaluateJavaScript("$('leaveGame').click()")
                                }
                                wait(1.1){
                                    check(app.game==nil && !game.window.isVisible && app.state.id==wallpaper,"exit button restores desktop")
                                    run(wall,"!config.paused"){v in
                                        check(v as? Bool==true,"original wallpaper resumes")
                                        resume()
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    wait(54){exit(7)}
    let monitor=CGRect(x:-1900,y:-250,width:1900,height:1024)
    let sample=sceneGeometry(monitor,[DesktopItem(point:CGPoint(x:-1850,y:-204),isFolder:true)], [CGRect(x:-400,y:15,width:360,height:180)], [[0.75,0.5,0.14,0.1]])
    check(sample.count==3 && sample[0][3]==1 && sample[1][3]==2 && sample[2][3]==3 && abs(sample[1][4]-360.0/1900)<0.001,"secondary monitor + widget extents + manual area")
    let p=DesktopItem(point:CGPoint(x:-1,y:-1),isFolder:false)
    let known=DesktopItem(point:CGPoint(x:496,y:181),isFolder:true)
    let sorted=FinderLayout(items:[known]+Array(repeating:p,count:10),sorted:true,gap:54,font:12,bottomLabel:true)
    let primary=CGRect(x:0,y:0,width:1800,height:1169),work=CGRect(x:0,y:44,width:1800,height:1038)
    let grid=sorted.resolve(screens:[primary,monitor],workArea:work,widgets:[])
    check(grid.count==11 && grid[0].point==CGPoint(x:1738,y:83) && grid[9].point==CGPoint(x:1614,y:83),"all missing slots in Finder auto-sort, column wrap and top inset")
    let mixed=FinderLayout(items:[known,p,p],sorted:false,gap:54,font:12,bottomLabel:true)
    let points=mixed.resolve(screens:[primary,monitor],workArea:work,widgets:[CGRect(x:1700,y:45,width:80,height:80)])
    check(points.count==3 && points[0]==known && points[1].point.y==195 && points[2].point.y==307,"preserve free placement and skip widget-covered cells")
    let tuned=sceneGeometry(primary,points,[],[],["0":[0.25,0.71]])
    check(tuned[0].count==6 && tuned[1][0]==0.25 && tuned[1][1]==0.71 && tuned[1][7]>0.9,"slot calibration and original position")
    if case .unavailable=FinderScan.failure(-1712), case .denied=FinderScan.failure(-1743) {
        check(true,"Finder timeout is distinct from denied access")
    } else { check(false,"Finder scan errors") }
    let logo=app.status.button?.image
    check(logo?.isTemplate==true && logo?.size==NSSize(width:18,height:18),"menu glyph is an 18 pt template")
    print("Detected widget count",desktopWidgets().count)
    // Keep unrelated windows on the test Mac out of timing assertions.
    app.state.auto=false
    app.panel.alphaValue=0.01
    app.panel.orderBack(nil)
    wait(1.2){
        app.js("send('layoutEdits',{margins:{},gridAdjust:{trial:{0:[0.48,0.51]}}})")
    }
    wait(1.5){
        run(app.ui,"selection('pond'); star();tuneValue('fish',13,true);apply();document.querySelectorAll('.tile').length"){v in
            check(v as? Int==15,"15 default scenes")
        }
    }
    wait(3.4){
        check(app.walls.count == NSScreen.screens.count && app.walls.count>0 && app.state.favs==["pond"],"bridge + screens")
        check(app.state.gridAdjust?["trial"]?["0"]==[0.48,0.51],"bridge saves calibrated slot")
        check(app.state.options?["pond"]?["fish"]==13,"scene options bridge")
        for wall in app.walls{
            check(wall.window.isVisible && wall.window.ignoresMouseEvents && wall.ready,"desktop \(wall.bounds) \(wall.window.frame)")
            print("config",wall.cfg,"occlusion",wall.window.occlusionState.rawValue);run(wall.web!,"[wall.width,wall.height,wall.getContext('2d').getImageData(30,30,1,1).data[3],tick,Number(document.hidden),Number(config.paused),last]"){v in
                print(v ?? "empty")
                let nums=v as? [Double] ?? []
                check(nums.count>=4 && nums[2]==255 && (nums[3]>0 || nums[4]==1),"animated opaque canvas")
            }
        }
    }
    wait(4){
        var simulated=app.state
        simulated.auto=true
        app.walls[0].update(simulated,[DesktopItem(point:CGPoint(x:100,y:100),isFolder:true)],[app.walls[0].bounds],sleeping:false,widgets:[CGRect(x:130,y:200,width:320,height:176)])
        run(app.walls[0].web!,"config.options.fish===13 && config.paused && config.icons.length===2 && config.icons[0][3]===1 && config.icons[1][3]===2 && config.icons[0][0]>0 && !!draw"){v in
            check(v as? Bool==true,"per-screen pause and simulated icon")
        }
        if app.walls.count>1 {check(app.walls[1].stopped==false,"other screen active")}
    }
    var existingDesktop:WKWebView?
    wait(4.35){
        app.togglePause()
        check(app.walls.allSatisfy{$0.stopped==true},"manual pause")
        app.togglePause()
        existingDesktop=app.walls.first?.web
        app.js("selection('space');apply()")
    }
    wait(4.97){
        check(existingDesktop===app.walls.first?.web && app.walls.first?.id=="space","reuse desktop renderer on switch")
        existingDesktop=nil
        app.js("change('multi',false);change('eco',true);change('speed',0.5);change('dim',0.25)")
    }
    wait(5.85){
        check(app.walls.count==1 && app.walls[0].id=="space" && app.walls[0].shade.alphaValue==0.25,"switch, single monitor, dim")
        run(app.walls[0].web!,"config.eco&&config.speed===0.5&&tick>0"){v in check(v as? Bool==true,"speed and eco")}
        app.addFile(assets.appendingPathComponent("mark.svg"))
    }
    wait(6.25){app.js("tuneValue('layer',3,true);apply()")}
    wait(7.8){
        print("media state",app.state.options?[app.state.id] ?? [:], app.walls.first?.web != nil, app.walls.first?.ready == true)
        check(app.walls.first?.photo?.image != nil,"local image")
        check(app.walls.first?.ready==true,"local overlay loaded")
        run(app.walls[0].web!,"config.options.layer===3 && config.id==='overlay' && !!draw"){v in check(v as? Bool==true,"snow overlay")}
        let html=Bundle.main.bundleURL.deletingLastPathComponent().appendingPathComponent("test.html")
        try! "<body>offline<script>window.test=42</script></body>".write(to:html,atomically:true,encoding:.utf8)
        app.addFile(html)
    }
    wait(8.4){app.js("apply()")}
    wait(10.0){
        check(app.walls.first?.kind=="html" && app.walls.first?.ready==true,"HTML loaded")
        run(app.walls[0].web!,"window.test===42 && !window.webkit?.messageHandlers?.app"){v in
            check(v as? Bool==true,"local scripts isolated")
            let video=Bundle.main.bundleURL.deletingLastPathComponent().appendingPathComponent("test.mov")
            makeVideo(video){
                app.addFile(video)
                wait(0.25){app.js("tuneValue('layer',1,true);apply()")}
                wait(1.65){
                    if let w=app.walls.first,let player=w.player{
                        check(w.kind=="video" && player.isMuted && player.rate>0,"silent video playback")
                        check(w.ready && w.web != nil,"video overlay")
                        app.togglePause()
                        check(player.rate==0,"pause video")
                    }else{check(false,"video loaded")}
                    app.restore()
                    check(app.walls.isEmpty && app.state.id=="" && !app.state.paused,"restore clears paused status")
                    app.js("jump(0);selection('atoll');apply()")
                    wait(1.75){
                        guard let wallpaper=app.walls.first,let web=wallpaper.web else{exit(6)}
                        run(web,"draw.gpu && !window.glError && document.getElementById('water')!=null && tick>0 && glCache.get(wall).engine.gl.getError()===0"){v in
                            check(v as? Bool==true,"WebGL coast is animating")
                            run(web,"config.icons.filter(x=>x[3]===2).length"){n in print("Visible on primary:",n ?? "none")}
                            run(web,"configure({...config,speed:1,icons:[[.5,.6,.05,1,.06,.1]]});void 0"){_ in
                                wait(2.25){
                                    run(web,"glCache.get(wall).engine.distance(450*wall.width/wall.height,540)<0 && !window.glError"){v in
                                        check(v as? Bool==true,"moving a folder created land")
                                        check(app.status.menu?.item(withTitle:"重播桌面生长动画") != nil,"desktop replay command is available")
                                        app.replayGrowth()
                                        run(web,"glCache.get(wall).engine.progress<0.2 && draw.gpu && !window.glError"){v in
                                            check(v as? Bool==true,"menu restarts live growth")
                                            checkPool()
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

import AVFoundation
func makeVideo(_ url:URL,_ done:@escaping ()->Void){
    let writer=try! AVAssetWriter(outputURL:url,fileType:.mov)
    let input=AVAssetWriterInput(mediaType:.video,outputSettings:[AVVideoCodecKey:AVVideoCodecType.h264,AVVideoWidthKey:128,AVVideoHeightKey:128])
    let stream=AVAssetWriterInputPixelBufferAdaptor(assetWriterInput:input,sourcePixelBufferAttributes:[kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_32BGRA])
    writer.add(input)
    writer.startWriting()
    writer.startSession(atSourceTime:.zero)
    var frame=0
    input.requestMediaDataWhenReady(on:DispatchQueue(label:"testvideo")){
        while input.isReadyForMoreMediaData {
            if frame==30{
                input.markAsFinished()
                writer.finishWriting {DispatchQueue.main.async {done()}}
                return
            }
            var buf:CVPixelBuffer?
            CVPixelBufferCreate(nil,128,128,kCVPixelFormatType_32BGRA,nil,&buf)
            let b=buf!
            CVPixelBufferLockBaseAddress(b,[])
            memset(CVPixelBufferGetBaseAddress(b)!,Int32(60+frame*5),CVPixelBufferGetBytesPerRow(b)*128)
            CVPixelBufferUnlockBaseAddress(b,[])
            _=stream.append(b,withPresentationTime:CMTime(value:Int64(frame),timescale:15))
            frame+=1
        }
    }
}
