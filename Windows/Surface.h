// Native fallback. Only accepts BGRA frames produced by our own renderer.
// The helper never samples desktop pixels or saves frames.
#include <thread>
struct Frame {
    uint32_t width{},height{};
    std::vector<unsigned char> pixels;
};
static Frame image,incoming;
static bool painted=false;
static int sx,sy,sw,sh;
static bool readAll(void* dest,DWORD size){
    auto data=static_cast<unsigned char*>(dest);
    while(size){
        DWORD got=0;
        if(!ReadFile(GetStdHandle(STD_INPUT_HANDLE),data,size,&got,nullptr)||!got)return false;
        data+=got;size-=got;
    }
    return true;
}
static void frames(HWND wnd){
    Frame& f=incoming;
    while(readAll(&f.width,4)&&readAll(&f.height,4)){
        if(!f.width||!f.height||f.width>8192||f.height>8192||f.width*f.height>16777216)break;
        f.pixels.resize(f.width*f.height*4);
        if(!readAll(f.pixels.data(),(DWORD)f.pixels.size()))break;
        if(!SendMessageW(wnd,WM_APP,0,(LPARAM)&incoming))break;
    }
    PostMessageW(wnd,WM_CLOSE,0,0);
}
static LRESULT CALLBACK surfaceProc(HWND wnd,UINT msg,WPARAM wp,LPARAM lp){
    switch(msg){
    case WM_NCHITTEST:return HTTRANSPARENT;
    case WM_ERASEBKGND:return 1;
    case WM_PAINT:{
        PAINTSTRUCT ps{};
        auto dc=BeginPaint(wnd,&ps);
        if(!image.pixels.empty()){
            BITMAPINFO bitmap{};
            auto& h=bitmap.bmiHeader;
            h.biSize=sizeof(h);h.biWidth=(LONG)image.width;h.biHeight=-(LONG)image.height;
            h.biPlanes=1;h.biBitCount=32;h.biCompression=BI_RGB;
            SetStretchBltMode(dc,COLORONCOLOR);
            int rows=StretchDIBits(dc,0,0,sw,sh,0,0,image.width,image.height,
                image.pixels.data(),&bitmap,DIB_RGB_COLORS,SRCCOPY);
            painted=rows!=0 && rows!=(int)GDI_ERROR;
        }
        EndPaint(wnd,&ps);
        return 0;
    }
    case WM_APP:{
        if(lp!=(LPARAM)&incoming)return 0;
        const bool first=image.pixels.empty();
        std::swap(image,incoming);
        Shell s;
        if(first){
            s=prepare();
            if(auto err=mount(wnd,GetCurrentProcessId(),s,sx,sy,sw,sh)){report(s,err);return 0;}
            SetTimer(wnd,1,2400,nullptr);
        }
        painted=false;
        InvalidateRect(wnd,nullptr,FALSE);
        UpdateWindow(wnd);
        if(first||!painted)report(s,painted?nullptr:"paint");
        return painted?1:0;
    }
    case WM_TIMER:{
        auto s=shell(false);
        if(inspect(wnd,s,sx,sy,sw,sh)){
            s=prepare();
            if(auto err=mount(wnd,GetCurrentProcessId(),s,sx,sy,sw,sh)){
                report(s,err);DestroyWindow(wnd);
            }
        }
        return 0;
    }
    case WM_DESTROY:PostQuitMessage(0);return 0;
    }
    return DefWindowProcW(wnd,msg,wp,lp);
}
static int surface(char** argv){
    sx=atoi(argv[2]);sy=atoi(argv[3]);sw=atoi(argv[4]);sh=atoi(argv[5]);
    WNDCLASSW cls{};
    cls.hInstance=GetModuleHandleW(nullptr);
    cls.lpfnWndProc=surfaceProc;
    cls.lpszClassName=L"TingyuSurface";
    if(!RegisterClassW(&cls))return 3;
    HWND wnd=CreateWindowExW(WS_EX_NOACTIVATE|WS_EX_TOOLWINDOW,cls.lpszClassName,
        L"",WS_POPUP,0,0,sw,sh,nullptr,nullptr,cls.hInstance,nullptr);
    if(!wnd)return 4;
    std::thread(frames,wnd).detach();
    MSG msg{};
    while(GetMessageW(&msg,nullptr,0,0)>0){TranslateMessage(&msg);DispatchMessageW(&msg);}
    return 0;
}
