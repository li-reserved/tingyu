// Tingyu: narrow Windows Explorer adapter. No injection or changes to system wallpaper.
// An inherited pipe connects this helper to the application's main process.
#define UNICODE
#define _UNICODE
#define WIN32_LEAN_AND_MEAN
#define _WIN32_WINNT 0x0A00
#include <windows.h>
#include <oleacc.h>
#include <oleauto.h>
#include <cstdio>
#include <cstdint>
#include <cstring>
#include <vector>
#include <algorithm>

struct Shell {
    HWND desktop{}, icons{}, worker{};
    bool raised{};
};

static BOOL CALLBACK findIcons(HWND top, LPARAM param) {
    auto &s=*reinterpret_cast<Shell*>(param);
    HWND view=FindWindowExW(top,nullptr,L"SHELLDLL_DefView",nullptr);
    if(!view || !FindWindowExW(view,nullptr,L"SysListView32",nullptr))return TRUE;
    DWORD owner=0,shellPid=0;
    GetWindowThreadProcessId(top,&owner);
    GetWindowThreadProcessId(s.desktop,&shellPid);
    if(owner!=shellPid)return TRUE;
    s.icons=view;
    s.raised=top==s.desktop && (GetWindowLongPtrW(top,GWL_EXSTYLE)&WS_EX_NOREDIRECTIONBITMAP);
    HWND backing=top==s.desktop?FindWindowExW(top,nullptr,L"WorkerW",nullptr):nullptr;
    if(backing){
        GetWindowThreadProcessId(backing,&owner);
        if(owner==shellPid){s.raised=true;s.worker=backing;}
    }
    if(s.raised)return FALSE;
    {
        HWND worker=FindWindowExW(nullptr,top,L"WorkerW",nullptr);
        while(worker) {
            GetWindowThreadProcessId(worker,&owner);
            if(owner==shellPid && IsWindowVisible(worker) &&
               !FindWindowExW(worker,nullptr,L"SHELLDLL_DefView",nullptr)){
                s.worker=worker;break;
            }
            worker=FindWindowExW(nullptr,worker,L"WorkerW",nullptr);
        }
    }
    return FALSE;
}

static Shell shell(bool create) {
    Shell s;
    s.desktop=FindWindowW(L"Progman",nullptr);
    if(!s.desktop)return s;
    if(create) {
        DWORD_PTR result=0;
        // Ask Explorer to create its background surface on classic desktops.
        SendMessageTimeoutW(s.desktop,0x052c,0xd,0,SMTO_ABORTIFHUNG,1000,&result);
        SendMessageTimeoutW(s.desktop,0x052c,0xd,1,SMTO_ABORTIFHUNG,1000,&result);
    }
    EnumWindows(findIcons,reinterpret_cast<LPARAM>(&s));
    return s;
}

// WS_EX_NOREDIRECTIONBITMAP alone does not mean Explorer has split the
// background out of the icon view. Require the actual WorkerW as well.
static Shell prepare(){
    auto s=shell(false);
    if(!s.worker)s=shell(true);
    if(!s.worker && s.desktop){
        DWORD_PTR result=0;
        SendMessageTimeoutW(s.desktop,0x052c,0,0,SMTO_ABORTIFHUNG,800,&result);
        for(int i=0;i<8 && !s.worker;i++){Sleep(60);s=shell(false);}
    }
    return s;
}

static bool above(HWND a,HWND b){
    if(!a||!b||a==b)return false;
    for(int i=0;i<512 && a;i++){
        a=GetWindow(a,GW_HWNDNEXT);
        if(a==b)return true;
    }
    return false;
}
static const char *inspect(HWND win,const Shell &s,int x,int y,int w,int h){
    if(!s.icons)return "icons";
    if(!s.worker)return "worker";
    if(GetParent(win)!=(s.raised?s.desktop:s.worker))return "parent";
    if(!IsWindowVisible(win) || IsIconic(win))return "hidden";
    if(s.raised){
        if(!above(s.icons,win)||!above(win,s.worker))return "order";
        if(!(GetWindowLongPtrW(win,GWL_EXSTYLE)&WS_EX_LAYERED))return "layer";
    }else if(!above(GetParent(s.icons),s.worker))return "order";
    RECT r{};
    if(!GetWindowRect(win,&r)||abs(r.left-x)>4||abs(r.top-y)>4||
        abs(r.right-x-w)>4||abs(r.bottom-y-h)>4)return "bounds";
    return nullptr;
}
static const char *mount(HWND win,DWORD appPid,const Shell &s,int x,int y,int w,int h) {
    DWORD pid=0;
    GetWindowThreadProcessId(win,&pid);
    if(pid!=appPid || w<1 || h<1)return "handle";
    if(!s.icons)return "icons";
    if(!s.worker)return "worker";
    HWND host=s.raised?s.desktop:s.worker;
    POINT p={x,y};
    if(!ScreenToClient(host,&p))return "origin";
    LONG_PTR flags=GetWindowLongPtrW(win,GWL_STYLE);
    SetWindowLongPtrW(win,GWL_STYLE,(flags & ~(WS_POPUP|WS_CAPTION|WS_THICKFRAME))|WS_CHILD);
    auto ex=(GetWindowLongPtrW(win,GWL_EXSTYLE)&~WS_EX_APPWINDOW)|WS_EX_TOOLWINDOW|WS_EX_NOACTIVATE|WS_EX_TRANSPARENT;
    if(s.raised)ex=(ex&~WS_EX_NOREDIRECTIONBITMAP)|WS_EX_LAYERED;
    SetWindowLongPtrW(win,GWL_EXSTYLE,ex);
    if(GetParent(win)!=host){
        SetLastError(0);
        if(!SetParent(win,host)&&GetLastError()!=0)return "parent";
        if(GetParent(win)!=host)return "parent";
    }
    if(s.raised&&!SetLayeredWindowAttributes(win,0,255,LWA_ALPHA))return "layer";
    const UINT keep=SWP_NOACTIVATE|SWP_NOOWNERZORDER;
    if(!SetWindowPos(win,s.raised?s.icons:HWND_TOP,p.x,p.y,w,h,
                     keep|SWP_FRAMECHANGED|SWP_SHOWWINDOW))return "position";
    if(s.raised&&!above(win,s.worker)){
        // Only lower Explorer's own static wallpaper within Progman.
        if(GetParent(s.worker)!=s.desktop ||
           !SetWindowPos(s.worker,HWND_BOTTOM,0,0,0,0,keep|SWP_NOMOVE|SWP_NOSIZE))return "order";
    }
    return inspect(win,s,x,y,w,h);
}
static void report(const Shell& s,const char *err){
    printf("{\"mode\":\"%s\",\"status\":\"%s\"}\n",s.raised?"raised":"classic",err?err:"ok");
    fflush(stdout);
}

// Read bounding rectangles only. MSAA supports both simple child IDs and
// individual IAccessible objects, with no desktop file paths or label text.
static std::vector<RECT> itemRects(HWND view) {
    std::vector<RECT> result;
    HWND list=FindWindowExW(view,nullptr,L"SysListView32",nullptr);
    if(!view || !list || !IsWindowVisible(list))return result;
    IAccessible *acc=nullptr;
    if(FAILED(AccessibleObjectFromWindow(list,OBJID_CLIENT,IID_IAccessible,(void**)&acc))||!acc)return result;
    long n=0;
    acc->get_accChildCount(&n);
    n=std::min(n,1024L);
    for(long start=0;start<n;){
        VARIANT items[64]={};
        long count=0;
        if(FAILED(AccessibleChildren(acc,start,std::min(64L,n-start),items,&count))||count<=0)break;
        for(long i=0;i<count;i++){
            VARIANT id=items[i];
            IAccessible *obj=acc;
            if(id.vt==VT_DISPATCH && id.pdispVal){
                obj=nullptr;
                id.pdispVal->QueryInterface(IID_IAccessible,(void**)&obj);
                id.vt=VT_I4;id.lVal=CHILDID_SELF;
            }
            long x=0,y=0,w=0,h=0;
            if(obj && id.vt==VT_I4 && SUCCEEDED(obj->accLocation(&x,&y,&w,&h,id))
                && w>=12&&h>=12&&w<1100&&h<1100)result.push_back({x,y,x+w,y+h});
            if(obj && obj!=acc)obj->Release();
            VariantClear(&items[i]);
        }
        start+=count;
    }
    acc->Release();
    return result;
}

static void scan(bool icons){
    auto s=shell(false);
    RECT active{};
    HWND front=GetForegroundWindow();
    wchar_t cls[128]={};
    GetClassNameW(front,cls,128);
    if(front && front!=s.desktop && wcscmp(cls,L"WorkerW") && wcscmp(cls,L"Shell_TrayWnd"))
        GetWindowRect(front,&active);
    auto items=icons?itemRects(s.icons):std::vector<RECT>{};
    printf("{\"shell\":%llu,\"front\":[%ld,%ld,%ld,%ld],\"items\":[",
        (unsigned long long)s.worker,active.left,active.top,active.right,active.bottom);
    bool first=true;
    for(const auto &r:items){
        printf("%s[%ld,%ld,%ld,%ld]",first?"":",",r.left,r.top,r.right,r.bottom);
        first=false;
    }
    puts("]}");
}

#include "Surface.h"
int main(int argc,char** argv){
    SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
    if(argc==6 && !strcmp(argv[1],"--surface"))return surface(argv);
    if(argc!=2)return 2;
    DWORD parent=strtoul(argv[1],nullptr,10);
    if(!parent)return 2;
    CoInitializeEx(nullptr,COINIT_APARTMENTTHREADED);
    char line[256];
    while(fgets(line,sizeof(line),stdin)){
        unsigned long long handle=0;
        int x=0,y=0,w=0,h=0;
        if(sscanf(line,"mount %llu %d %d %d %d",&handle,&x,&y,&w,&h)==5){
            auto s=prepare();
            report(s,mount((HWND)handle,parent,s,x,y,w,h));
        }else if(sscanf(line,"check %llu %d %d %d %d",&handle,&x,&y,&w,&h)==5){
            auto s=shell(false);
            report(s,inspect((HWND)handle,s,x,y,w,h));
        }
        else if(sscanf(line,"table %d %d %d %d",&x,&y,&w,&h)==4){
            // Forward the left button only on the exposed Explorer desktop.
            // An application window, taskbar or widget cancels the gesture.
            POINT p{};
            HWND hit=nullptr;
            if(GetCursorPos(&p)&&p.x>=x&&p.y>=y&&p.x<x+w&&p.y<y+h)hit=WindowFromPoint(p);
            HWND view=hit?GetParent(hit):nullptr;
            DWORD pid=0,explorer=0;
            if(hit)GetWindowThreadProcessId(hit,&pid);
            GetWindowThreadProcessId(GetShellWindow(),&explorer);
            wchar_t cls[48]={};
            if(view)GetClassNameW(view,cls,48);
            if(pid && pid==explorer && !wcscmp(cls,L"SHELLDLL_DefView")
                && FindWindowExW(view,nullptr,L"SysListView32",nullptr)==hit){
                printf("[%ld,%ld,%d]\n",p.x-x,p.y-y,(GetAsyncKeyState(VK_LBUTTON)&0x8000)?1:0);
            }else puts("null");
        }
        else if(!strncmp(line,"scan ",5))scan(line[5]=='1');
        else puts("false");
        fflush(stdout);
    }
    CoUninitialize();
    return 0;
}
