/* 좁은 세로 화면의 항해 윗줄: 단추가 화면 밖으로 나가지 않게 폭을 나누고, 알림은 단추 줄 아래에 놓는다.
   표시만 다룬다. 폭 480 이하 세로에 적용하고, 낮은 가로 화면은 입체 항해 알림이 배치 단추를 피하게만 한다. PC와 단추의 동작은 그대로다. */
(()=>{'use strict';
const q='@media(max-width:480px) and (orientation:portrait)',s=document.createElement('style');
s.textContent=q+`{
body.sea-corners #hudL{gap:0 5px;padding:0 2px 0 11px;font-size:11.5px;max-width:calc(100vw - 16px);box-sizing:border-box}
body.sea-corners #hudL .sea-wind{font-size:10.5px;padding-left:4px}
body.sea-corners #hudL .sea-keyval{gap:2px}
body.sea-corners #hudL .sea-pause,body.sea-corners #hudL .xpb{min-width:34px;width:34px}
body.sea-corners #hudTL{display:flex;flex-wrap:wrap!important;width:calc(100vw - 16px);max-width:calc(100vw - 16px)!important}
body.sea-corners #hudTL>.btn.btn.btn{flex:1 1 0;min-width:52px;padding:0 2px;gap:3px}
body.sea-corners #hudTL>#seaBgmRetry.btn.btn{flex:0 0 auto;order:200;padding:0 9px}
body.sea-corners:not(.jv-sail3d-active) #jv-notice-fly{top:max(calc(96px + env(safe-area-inset-top,0px)),var(--jv-sea-top,0px))}
body.sea-corners #ver{top:max(calc(100px + env(safe-area-inset-top,0px)),var(--jv-sea-top,0px))!important;bottom:auto!important}
}
/* 돈이 천만 냥을 넘으면 상태판이 두 줄로 늘어 화면을 덮었다. 날짜를 돈 위에 얹어 한 줄 높이를 지킨다. */
@media(max-width:389px) and (orientation:portrait){body.sea-corners #hudL{position:relative;gap:0 3px;padding:0 1px 0 9px;font-size:11px}body.sea-corners #hudL .sea-date+.sea-keyval .sea-icon{display:none}body.sea-corners #hudL .sea-wind{font-size:10px;padding-left:3px}body.sea-corners #hudL .sea-date{display:block!important;position:absolute;left:10px;top:9px;font-size:10.5px!important;line-height:1.2}body.sea-corners #hudL .sea-date+.sea-keyval{transform:translateY(7px);min-width:52px}}
@media(max-width:345px) and (orientation:portrait){body.sea-corners #hudTL>.btn.btn.btn{min-width:44px}body.sea-corners #hudTL>.btn .sea-icon{display:none}body.sea-corners #hudB>* .btn.btn{padding-left:3px;padding-right:3px;min-width:44px;gap:2px;font-size:12px}body.sea-corners #hudB #bHelm .sea-icon{display:none}}
/* 자동 항해 때 생기는 둘째 줄(목적지와 끄기)이 상태판 아래 테두리에 걸치지 않게 한다. */
@media(max-width:480px) and (orientation:portrait){body.sea-corners #hudL:has([data-awstop],[data-relay-resume]){padding-bottom:7px}}
/* 입체 항해: 알림은 오른쪽 아래(단추 줄 위), 배치 단추는 세로 화면에서 왼쪽 아래에 두어 항구 이름표, 나침반, 지구본을 가리지 않게 한다. 조타 키가 열리면 그만큼 올린다. */
@media(max-width:480px) and (orientation:portrait),(max-height:500px) and (orientation:landscape){
body.jv-sail3d-active{--jv-sea-low:calc(max(5px,env(safe-area-inset-bottom,0px)) + 53px)}
body.jv-sail3d-active:has(#helmControl:not([hidden])){--jv-sea-low:calc(max(5px,env(safe-area-inset-bottom,0px)) + 127px)}
body.jv-sail3d-active #jv-notice-fly{top:auto!important;left:auto!important;bottom:var(--jv-sea-low)!important;right:calc(6px + env(safe-area-inset-right,0px));width:min(170px,50vw)}
body.jv-sail3d-active #jv-layout-open.float{top:auto!important;right:auto!important;left:calc(6px + env(safe-area-inset-left,0px))!important;bottom:var(--jv-sea-low)!important;transform:none!important}
body.sea-corners:has(#helmControl:not([hidden])):has(#hud.on) #toast{bottom:calc(max(5px,env(safe-area-inset-bottom,0px)) + 127px)!important}
}
@media(max-height:500px) and (orientation:landscape){body.jv-sail3d-active #jv-layout-open.float{left:auto!important;right:calc(6px + env(safe-area-inset-right,0px))!important}body.jv-sail3d-active #jv-notice-fly{right:calc(100px + env(safe-area-inset-right,0px))}}
/* 세로 입체 항해: 알림 글이 왼쪽 아래 배치 단추에 가리지 않게 그 위에 놓는다. */
@media(max-width:480px) and (orientation:portrait){body.jv-sail3d-active:has(#hud.on):not(:has(#helmControl:not([hidden]))) #toast{bottom:calc(var(--jv-sea-low) + 52px)!important}}
/* 조타 중인 작은 화면: 배치 단추는 잠시 감추고 알림은 한 장씩만. 왼쪽에 두어 지구본과 조타 키를 가리지 않는다. */
@media(max-width:480px) and (orientation:portrait),(max-height:500px) and (orientation:landscape){
body.jv-sail3d-active:has(#helmControl:not([hidden])) #jv-layout-open.float{display:none!important}
body.jv-sail3d-active:has(#helmControl:not([hidden])) #jv-notice-fly .jv-notice-card~.jv-notice-card{display:none}
}
@media(max-height:500px) and (orientation:landscape){body.jv-sail3d-active:has(#helmControl:not([hidden])) #jv-notice-fly{left:calc(6px + env(safe-area-inset-left,0px))!important;right:auto!important;bottom:calc(max(5px,env(safe-area-inset-bottom,0px)) + 53px)!important}}
@media(max-height:380px) and (orientation:landscape){#sail-navigation-hud[data-size="2"] .snh-map small{display:none}}
@media(max-width:480px) and (max-height:700px) and (orientation:portrait){
body.jv-sail3d-active:has(#helmControl:not([hidden])) #jv-notice-fly{left:calc(6px + env(safe-area-inset-left,0px))!important;right:auto!important;width:146px}
body.jv-sail3d-active:has(#helmControl:not([hidden])):has(#jv-notice-fly .jv-notice-card):has(#hud.on) #toast{bottom:calc(max(5px,env(safe-area-inset-bottom,0px)) + 187px)!important}
body.jv-sail3d-active:has(#helmControl:not([hidden])) #sail-navigation-hud .snh-map small{display:none}
}
/* 안내문이 화면보다 길면 「다음」이 화면 밖에 숨으므로 항상 아래에 보이게 붙인다. 글은 밀어서 읽는다. */
@media(max-height:700px){#tutG button[data-gnext]{position:sticky;bottom:0;z-index:1}}
@media(max-height:700px) and (max-width:480px) and (orientation:portrait){#tutG{font-size:14px;line-height:1.4}}
/* 항구: 「화면 배치」가 오른쪽 가운데에서 장비·물품·배 설명을 덮었다. 시설 단추 아홉 개 다음의 빈칸으로 옮긴다. */
@media(max-width:679px) and (orientation:portrait){body:has(#panel.port.on .prail>:nth-child(9):last-child) #jv-layout-open.float{top:calc(max(8px,env(safe-area-inset-top,0px)) + 49px)!important;right:calc(12px + env(safe-area-inset-right,0px))!important;left:auto!important;bottom:auto!important;transform:none!important;min-height:40px;height:40px;width:calc((100vw - 44px)/5);min-width:44px;box-sizing:border-box}}
@media(max-height:420px) and (orientation:landscape){body:has(#panel.port.on .prail>:nth-child(9):last-child) #jv-layout-open.float{top:calc(max(8px,env(safe-area-inset-top,0px)) + 211px)!important;left:calc(max(10px,env(safe-area-inset-left,0px)) + 60px)!important;right:auto!important;bottom:auto!important;transform:none!important;min-width:54px;width:54px;padding:3px;box-sizing:border-box}body:has(#panel.port.on .prail>:nth-child(9):last-child) #jv-layout-open.float span{display:none}}
/* 인물 창: 「화면 배치」가 장비 탭과 능력치 설명을 덮지 않게 세로는 전체 화면 단추 아래, 낮은 가로는 초상화 아래쪽 구석에 둔다. */
@media(max-width:679px) and (orientation:portrait){body:has(#charw.on) #jv-layout-open.float{top:calc(max(6px,env(safe-area-inset-top,0px)) + 46px)!important;right:calc(6px + env(safe-area-inset-right,0px))!important;transform:none!important}}
@media(max-height:500px) and (orientation:landscape){body:has(#charw.on) #jv-layout-open.float{top:auto!important;right:auto!important;left:calc(8px + env(safe-area-inset-left,0px))!important;bottom:calc(22px + env(safe-area-inset-bottom,0px))!important;transform:none!important}body:has(#charw.on) #jv-layout-open.float span{display:none}}
/* 세로 화면의 항구와 인물 창: 알림 글이 좁은 기둥처럼 접혀 여러 줄로 덮던 것을 화면 폭만큼 펴서 줄 수를 줄인다. */
@media(max-width:480px) and (orientation:portrait){body:has(#panel.port.on:not(.pview)) #toast,body:has(#charw.on) #toast{width:max-content;max-width:calc(100vw - 24px)!important;box-sizing:border-box;font-size:12.5px;padding:7px 10px}body:has(#charw.on) #toast{top:auto;bottom:18px}}
/* 작은 세로 화면의 인물 창: 낮은 이름표에 세 줄이 들어가 이름이 잘리므로 이름만 또렷이 보인다. */
@media(max-width:480px) and (max-height:700px) and (orientation:portrait){#charw .cbust .plate{display:flex;align-items:center;justify-content:center;padding:0}#charw .cbust .plate small{display:none}#charw .cbust .plate b{font-size:12px;line-height:1;margin:0;white-space:nowrap}}
/* 휴대폰 가로 화면의 시장: 상품 칸이 110픽셀로 좁아 「물품 찾기」가 정렬 줄에 가리고 상품이 두 칸뿐이었다. 칸을 넓히고 제목 옆에 단추를 나란히 둔다. */
@media(min-width:680px) and (max-height:460px) and (orientation:landscape){
#panelIn .pmain[data-facility=market] .mgrid-stage{--stall-x:15.5%;--stall-w:34%;--stall-top:25%;--hold-top:41%;--hold-bottom:90%}
#panelIn .mgrid-stage .mgrid-pane[data-mgrid-scene="stall"] .mgrid-front-controls{flex-direction:row;align-items:stretch;gap:4px}
#panelIn .mgrid-stage .mgrid-pane[data-mgrid-scene="stall"] .mgrid-head{flex:1 1 0;min-width:0}
#panelIn .mgrid-stage .mgrid-pane[data-mgrid-scene="stall"] .mgrid-head small{font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
#panelIn .mgrid-stage .mgrid-pane[data-mgrid-scene="stall"] .mgrid-sidebtn{flex:0 0 auto}
#panelIn .mgrid-stage .mgrid-pane[data-mgrid-scene="hold"] .mgrid-front-controls{top:2.5%}
#panelIn .mgrid-stage .mgrid-pane[data-mgrid-scene="stall"] .sg-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}
#panelIn .mgrid-stage .mgrid-actorstage-hero{left:47%;width:19%}
}
/* 폭 389 이하 항구 머리줄: 전경·전체 화면 단추가 둘째 줄로 밀려 40픽셀을 차지하던 것을 한 줄에 담는다. */
@media(max-width:389px) and (orientation:portrait){#panelIn .port-header .port-quick{gap:3px;flex-wrap:nowrap}#panelIn .port-header .port-quick .btn.btn:not(.jv-fs-global),#panelIn .port-header .port-quick summary{padding-left:3px!important;padding-right:3px!important;white-space:nowrap}}
@media(max-width:345px) and (orientation:portrait){#panelIn .port-header .port-quick{gap:2px}#panelIn .port-header .port-quick .btn.btn:not(.jv-fs-global),#panelIn .port-header .port-quick summary{font-size:10px!important;padding-left:1px!important;padding-right:1px!important;min-width:28px}#panelIn .port-header .port-quick .jv-fs-global{width:34px;min-width:34px}}
/* 세로 화면 시장: 상품 칸 제목의 도움말이 틀 밖으로 나가 상인 그림과 겹치던 것을 틀 안에서 두 줄로 접는다. */
@media(max-width:480px) and (orientation:portrait){#panelIn .mgrid-stage .mgrid-pane[data-mgrid-scene="stall"] .mgrid-head small{max-width:100%;white-space:normal;word-break:keep-all;line-height:1.2;font-size:10.5px}}
/* 폭 736~843 휴대폰 가로: 항구 머리줄이 두 줄이라 내용이 170픽셀만 보였다. 넓은 가로 화면처럼 한 줄로 둔다. */
@media(min-width:736px) and (max-width:843px) and (max-height:420px) and (orientation:landscape){#panel.port #panelIn .port-header{grid-template-columns:minmax(0,1fr) auto auto;grid-template-areas:"heading stats tools";gap:4px 6px}#panel.port #panelIn .port-header .pstat{flex-direction:column;align-items:flex-end;gap:2px}#panel.port #panelIn .port-header .pstat .chip{font-size:11px!important}#panel.port #panelIn .port-header .pstat .chip small{display:none}#panel.port #panelIn .port-quick{gap:3px;flex-wrap:nowrap}#panel.port #panelIn .port-quick>.btn:not(.jv-fs-global),#panel.port #panelIn .port-more>summary{font-size:11px!important;padding:3px!important;min-width:30px;white-space:nowrap}}
/* 접는 휴대폰(폭 481~679 세로) 항구: 알림을 시설 단추 두 줄 아래로 내린다. */
@media(min-width:481px) and (max-width:679px) and (orientation:portrait){body:has(#panel.port.on) #jv-notice-fly{top:calc(max(8px,env(safe-area-inset-top,0px)) + 98px)!important}}
/* 태블릿 세로 시장: 상품 칸이 좁아 정렬 고르기가 눌려 안 보이던 것을 넓힌다. */
@media(min-width:680px) and (max-width:900px) and (min-height:461px){#panelIn .pmain[data-facility=market] .mgrid-stage{--stall-w:27%}#panelIn .mgrid-stage .mgrid-pane[data-mgrid-scene="stall"] .sg-grid{grid-template-columns:repeat(3,minmax(0,1fr))}#panelIn .mgrid-stage .mgrid-actorstage-hero{left:44%;width:20%}}
/* 항구에서 「전설 소환석」이 시장·저장 목록의 단추를 덮으므로 출항 줄의 왼쪽 빈칸에 놓는다. */
@media(max-width:480px) and (orientation:portrait){body:not(:has(#hud.on)) #tutStone{left:16px;right:auto;bottom:max(14px,calc(env(safe-area-inset-bottom,0px) + 6px));width:calc(100vw - 242px);max-width:150px;min-height:44px;padding:2px 4px;font-size:12px;line-height:1.2;white-space:normal;box-sizing:border-box}}
/* 통역 안내는 좁고 길어서 아래 단추(출항·멈춤·조타)를 덮었다. 넓고 낮게 펴서 아래 단추 줄 위에 놓는다. */
@media(max-width:480px) and (orientation:portrait){.lghint.lghint{left:10px;right:10px;width:auto;max-width:none;transform:none;bottom:calc(max(6px,env(safe-area-inset-bottom,0px)) + 62px);box-sizing:border-box;font-size:13px}.lghint.lghint img{height:96px;width:auto;max-width:72px;object-fit:contain}.lghint.lghint p{font-size:13px}.lghint.lghint>div{flex:1;min-width:0}}
@media(max-height:500px) and (orientation:landscape){.lghint.lghint{bottom:calc(max(6px,env(safe-area-inset-bottom,0px)) + 54px)}}
/* 낮은 가로 화면의 항구에서는 숙련 알림이 더보기·전경·전체화면을 덮어 왼쪽 단추 기둥 아래 빈칸으로 내린다. */
@media(max-height:500px) and (orientation:landscape){body:not(:has(#hud.on)):has(.scr.on .sailbtns) #jv-notice-fly{top:auto;bottom:calc(8px + env(safe-area-inset-bottom,0px));right:auto;left:calc(8px + env(safe-area-inset-left,0px));width:120px}}
/* 해전: 버전 글씨가 전황 글과 창 위에 겹치던 것을 감추고, 사거리 설명이 네 줄로 접히지 않게 칸을 나눈다. */
body:has(#navw.on) #ver,#navw:has(#nPop .npop) .ntop>b,#navw:has(#nPop .npop) #nTurn{visibility:hidden}
#navw .ninfo.ninfo[data-side=p] .ns-readouts{grid-template-columns:auto auto minmax(0,1fr) auto}
#navw .ninfo.ninfo[data-side=e] .ns-readouts{grid-template-columns:auto auto minmax(0,1fr)}
@media(max-width:480px) and (orientation:portrait),(max-height:500px) and (orientation:landscape){body:has(#navw.on .nform) #toast{top:calc(8px + env(safe-area-inset-top,0px));bottom:auto}}
/* 세로 휴대폰 해전의 알림 글도 좁은 기둥으로 접히지 않게 화면 폭만큼 편다. */
@media(max-width:480px) and (orientation:portrait){body:has(#navw.on) #toast{width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box;font-size:12.5px;padding:6px 10px;text-wrap:balance}body:has(#navw.on):not(:has(#navw .nform)) #toast{bottom:calc(196px + env(safe-area-inset-bottom,0px));top:auto}}
/* 세로 휴대폰 해전: 전체 화면 단추를 메뉴 둘째 줄에 넣어 한 줄을 아끼고, 그 아래 줄에 전투 메시지와 배치 단추를 나란히 둔다. 전설 배의 게이지가 있으면 왼쪽으로 비킨다. */
@media(max-width:480px) and (orientation:portrait){
#navw .ntop .jv-fs-docked.btn.btn{order:5}
body:has(#navw.on:not(.quick-sea)) #jv-layout-open.float{top:calc(112px + env(safe-area-inset-top,0px))!important;right:calc(6px + env(safe-area-inset-right,0px))!important;left:auto!important;bottom:auto!important;transform:none!important}
#navw.on .nlog{top:calc(115px + env(safe-area-inset-top,0px));left:6px;right:58px;max-width:none;width:fit-content;transform:none;text-align:left;font-size:12px;box-sizing:border-box}
body:has(#navw.on .nlegend:not([hidden]) #nLegendGauge:not(:empty)) #jv-layout-open.float{right:auto!important;left:calc(6px + env(safe-area-inset-left,0px))!important}
#navw.on:has(.nlegend:not([hidden]) #nLegendGauge:not(:empty)) .nlog{left:58px;right:134px}
}
/* 가로 휴대폰과 태블릿 해전: 메시지가 배속 단추 밑에 숨던 것을 단추 줄 아래로 내리고, 배치 단추는 작게 줄여 오른쪽 위로 올린다. */
@media(max-height:500px) and (orientation:landscape){
#navw.on .nlog{top:52px;left:470px;right:66px;max-width:none;width:fit-content;transform:none;text-align:left;font-size:12px;box-sizing:border-box}
body:has(#navw.on:not(.quick-sea)) #jv-layout-open.float{top:98px!important;right:calc(8px + env(safe-area-inset-right,0px))!important;left:auto!important;bottom:auto!important;transform:none!important}
body:has(#navw.on:not(.quick-sea)) #jv-layout-open.float span{display:none}
}
@media(min-width:481px) and (max-width:1000px) and (min-height:501px){#navw.on .nlog{top:58px}}
/* 1대1: 버전 글씨가 능력 판 위에 겹치던 것을 감추고, 알림 글은 낮고 넓게 펴서 싸우는 두 사람을 가리지 않게 능력 판 아래에 둔다. */
body:has(#duel.on) #ver{visibility:hidden}
@media(max-width:480px) and (orientation:portrait){
body:has(#duel.on) #toast{top:158px;bottom:auto;width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box;font-size:12.5px;padding:6px 10px}
#duel#duel .dcard{padding:9px 8px}
#duel#duel .dcard small{letter-spacing:-.4px}
}
@media(max-width:345px) and (orientation:portrait){#duel#duel .dcard .pt{width:25px;height:36px}#duel#duel .dcard small{font-size:9.5px;letter-spacing:-.6px}#duel#duel .dplan-head{white-space:nowrap;font-size:11px}#duel#duel .dplan-head small{font-size:9.5px;letter-spacing:-.4px}}
@media(max-height:500px) and (orientation:landscape){body:has(#duel.on) #toast{top:104px;font-size:13px;padding:6px 12px}}
/* 일기토의 공격 단추는 화면 아래에 있으므로 「멈췄나요?」는 왼쪽 가운데로 올려 가리지 않게 한다. */
body:has(#duel.on) #jvSOS{bottom:auto;top:42%}
/* 문물 도감: 칸의 최소 폭이 좁은 화면보다 넓어 글 오른쪽이 잘리던 것을 막는다. */
.tcgrid.tcgrid{grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr))}
/* 내 함대: 배치 단추가 속도 설명을, 버전 글씨가 직책 단추를 덮지 않게 머리줄의 빈 곳에 둔다. */
@media(max-width:480px) and (orientation:portrait){body:has(#panel.on .fp-manage) #jv-layout-open.float{top:calc(39px + env(safe-area-inset-top,0px))!important;right:112px!important;left:auto!important;bottom:auto!important;transform:none!important}body:has(#panel.on .fp-manage) #ver{visibility:hidden}
/* 대기소: 좁은 임무 칸에는 「빈 칸」만 남긴다. 고르는 방법은 바로 아래 목록에 적혀 있다. */
#qtw .qslot:not(.on):not(.lock) small+small{display:none}
/* 세계지도: 확대 단추 네 개를 한 줄로 놓아 지도가 위로 올라오게 한다. */
#panel .jv-world-tools{flex-wrap:nowrap;gap:4px}#panel #panelIn .jv-world-tools .wvctl{flex-wrap:nowrap;gap:3px;margin:0}#panel .jv-world-tools .btn.btn{padding-left:7px;padding-right:7px;min-width:36px;white-space:nowrap}
}
@media(max-height:500px) and (orientation:landscape){body:has(#panel.on .fp-manage) #jv-layout-open.float{top:calc(30px + env(safe-area-inset-top,0px))!important;right:128px!important;left:auto!important;bottom:auto!important;transform:none!important}}
/* 입체 항해: 배가 걸렸을 때 뜨는 「넓은 바다로」와 작은 포구·임무 단추가 배치 단추 밑에 깔리지 않게 그 위로 올린다. */
@media(max-width:480px) and (orientation:portrait){
body.jv-sail3d-active:has(#hudB.on #bFree:not([style*="none"]),#hudB.on #jvHamlet:not([hidden]),#hudB.on #bHuntTargets:not([hidden])) #jv-layout-open.float{bottom:calc(var(--jv-sea-low) + 50px)!important}
body.jv-sail3d-active:has(#hudB.on #bHuntTargets:not([hidden])):has(#hudB.on #bFree:not([style*="none"]),#hudB.on #jvHamlet:not([hidden])) #jv-layout-open.float{bottom:calc(var(--jv-sea-low) + 98px)!important}
}/* 항구에서 펼치는 창(동료·일감, 일기토, 소문 등): 창이 항구 머리줄과 전체 화면 단추 밑에 깔려 제목과 닫기 단추가 가려지던 것을 위로 올린다. */
#panelIn:has(.jv-port-info[open]) .port-header{z-index:0}
body:has(#panel.on .jv-port-info[open]) :is(#jvGlobalFS,#jv-layout-open,#ver){visibility:hidden}
#panelIn .jv-port-info-body summary small{background:#1c2a2ed9;border-radius:4px;padding:1px 6px}
/* 직책 배치: 세로는 첫 줄에 제목·전체 화면·배치 단추를 두고, 낮은 가로는 배치 단추를 배 그림의 빈 바다로 옮겨 보직 칸을 가리지 않게 한다. */
body:has(#postw.on) #ver{visibility:hidden}
@media(max-width:480px) and (orientation:portrait){
#postw.on .pwh>*{order:3}#postw.on .pwh>h2{order:1;flex:1 1 calc(100% - 108px)}#postw#postw.on .pwh>#jvGlobalFS{order:2;margin:0 50px 0 0!important}#postw.on .pwh>.sp{display:none}#postw.on .pwh>.pwtabs{order:4}
body:has(#postw.on) #jv-layout-open.float{top:calc(7px + env(safe-area-inset-top,0px))!important;right:calc(12px + env(safe-area-inset-right,0px))!important;left:auto!important;bottom:auto!important;transform:none!important}
/* 배 정보: 그림과 능력을 반씩 나눠 그림이 손톱만 하던 것을 위아래로 놓고, 제목은 단추에 닿기 전에 줄을 바꾼다. */
.shipv .svmain.svmain{grid-template-columns:minmax(0,1fr)}.shipv .svmain .svtag{width:17px;height:17px;font-size:11px}
.shipv .svst .svstat{grid-template-columns:repeat(3,minmax(0,1fr))}
.shipv .svhd .svtitle{max-width:calc(100vw - 184px)}
.shipv .svin{height:92dvh;max-height:92dvh}
/* 인물 창: 탭 여섯 개를 세 칸씩 두 줄로 놓아 글자가 접히거나 겹치지 않게 한다. */
#charw#charw .chead{grid-template-columns:repeat(3,minmax(0,1fr))}#charw#charw .chead .sp{display:none}#charw#charw .chead>.btn{white-space:nowrap}
}
@media(max-height:500px) and (orientation:landscape){body:has(#postw.on) #jv-layout-open.float{top:auto!important;right:auto!important;left:calc(64vw - 56px)!important;bottom:calc(14px + env(safe-area-inset-bottom,0px))!important;transform:none!important}}
/* 항구 「더보기」: 단추 자리에 맞춰 왼쪽으로 펴지면서 320폭에서 내용이 화면 밖으로 나가던 것을 머리줄 오른쪽 끝에 맞춘다. */
@media(max-width:480px) and (orientation:portrait){
#panel.port .port-header{position:relative}#panel.port .port-header .port-more{position:static}
/* 바다 메뉴와 자동 항해 계획: 배치 단추를 지도 대신 제목 줄의 빈 곳에 두고, 확대 단추를 한 줄로 놓는다. */
body:has(#panel.on:not(.port)):not(:has(#panel.on .fp-manage)) #ver{visibility:hidden}
body:has(#panel.on:not(.port)):not(:has(#panel.on .fp-manage)) #jv-layout-open.float{top:calc(7px + env(safe-area-inset-top,0px))!important;right:58px!important;left:auto!important;bottom:auto!important;transform:none!important}
}
/* 장비·소지품: 제목·돈·닫기를 첫 줄에, 탭을 다음 줄에 모으고 글자가 테두리 무늬에 닿지 않게 안쪽 여백을 둔다. */
@media(max-width:480px) and (orientation:portrait){
#jvItm#jvItm .iw{padding:18px 14px 16px}
#jvItm#jvItm header>*{order:2}#jvItm#jvItm header>h3{order:0;margin:0;flex:1 1 calc(100% - 182px);white-space:nowrap}#jvItm#jvItm header>:not(.btn):not(h3){order:1;font-size:13px}#jvItm#jvItm header>.ix{order:1;margin:0}#jvItm#jvItm header>.btn:not(.ix){flex:1 1 22%;margin:0;padding:4px 0;font-size:11px;letter-spacing:-.4px;white-space:nowrap}#jvItm#jvItm header>.btn:not(.ix)>*{display:none}#jvItm#jvItm header:has(>.btn:nth-of-type(6))>.btn:not(.ix){flex-basis:30%}
#jvInv#jvInv .jv-inv .sheet>.pane{padding:15px 10px 12px}
}
@media(max-height:500px) and (orientation:landscape){#jvItm#jvItm header>h3{display:none}#jvItm#jvItm header{flex-wrap:nowrap}}
#charw .csec>span:first-child{white-space:nowrap}
/* 낮은 가로 화면(844×390 등): 배치 단추의 글자를 빼고 그림만 남겨 옆의 닫기 단추와 도움말을 덮지 않게 한다. 이름은 aria-label로 읽힌다. */
@media(max-height:500px) and (orientation:landscape){#jv-layout-open.float{width:44px!important;min-width:0!important}#jv-layout-open#jv-layout-open.float span{display:none!important}body:has(.shipv .svin) #jv-layout-open#jv-layout-open.float{right:calc((100vw - min(760px,96vw))/2 + 112px)!important}}
/* 물품 상세의 이익률: 손해일 때도 초록이던 글자를 붉게 한다. */
.mgrid-return.loss b{color:#a52c24}
/* 창고·물품 상세(세로): 창 위아래에 한 줄씩 비워 배치 단추가 닫기 단추를 덮지 않게 하고, 창고 머리글을 한 줄로 모은다. */
@media(max-width:480px) and (orientation:portrait){
.sg-cover .sg-paper,.warew .wbox{max-height:calc(100dvh - 108px)!important}
body:has(.sg-cover .sg-paper,.warew .wbox) #jv-layout-open#jv-layout-open#jv-layout-open.float{top:calc(6px + env(safe-area-inset-top,0px))!important;right:8px!important;left:auto!important;bottom:auto!important;transform:none!important}
.market-grid-ware .wtop.wtop{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:0 6px}.market-grid-ware .wtop>b{word-break:keep-all;font-size:15px}.market-grid-ware .wtop>.btn{grid-row:1/3;margin:0}.market-grid-ware .wtop>[data-ware]{grid-column:2}.market-grid-ware .wtop>[data-wx]{grid-column:3}
}
/* 바다에서 연 창: 왼쪽 아래 「항해 중」 상자가 메뉴 단추를 덮던 것을 작은 화면에서 감춘다(날짜와 해역은 메뉴 첫 줄에 있다). 긴 단추는 줄을 바꾼다. */
@media(max-width:480px),(max-height:500px){body.seaview #seaBadge{display:none}}
@media(max-width:480px){#panel:not(.port) #panelIn>.btn{max-width:100%;box-sizing:border-box;white-space:normal}.famecols{grid-template-columns:minmax(0,1fr)}}
/* 알림 글이 세로 화면에서 좁은 기둥으로 접혀 길어지던 것을 화면 폭만큼 펴고, 가장 좁은 폭에서는 지도 확대 단추의 안쪽 여백을 줄여 「내 배」 글자가 단추 안에 들어가게 한다. */
@media(max-width:480px) and (orientation:portrait){#toast{width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box}}
@media(max-width:350px){#panel #panelIn .jv-world-tools{gap:3px}#panel #panelIn .jv-world-tools .wvctl{gap:2px}#panel #panelIn .jv-world-tools .btn.btn{flex:none;padding-left:4px;padding-right:4px;min-width:34px;font-size:12px}}
/* 바다 메뉴 위에 연 항해일지와 장비·소지품: 뒤쪽 메뉴의 전체 화면 단추가 닫기 단추를 덮지 않게 감춘다. 발견록 머리글은 설명을 다음 줄로 내린다. */
@media(max-width:480px),(max-height:500px){body:has(#jvItm[style*="flex"] .iw,.jvlog .log-bound) #jvGlobalFS:not(.jv-fs-docked){visibility:hidden}}
@media(max-width:480px){.fdbk .fdhd{flex-wrap:wrap}.fdbk .fdhd>small{order:3;flex:1 0 100%}.fdbk .fdhd>.btn{margin-left:auto}}
.jv-fs-modal-row{float:right;margin:0 0 4px 8px;position:relative;z-index:2}
@media(max-width:679px),(max-height:500px){.awask:is(.ctw,.tcw,.rcw,.encw)>.pcard>.row:last-child,dialog.pcard>.row:last-child{position:sticky;bottom:-10px;margin-bottom:-10px;padding:6px 0 10px;background:linear-gradient(#0000,var(--jv-foot,#f5ecd8) 22%);z-index:2}dialog.fleet-order{--jv-foot:#3a2115}}
@media(max-height:500px) and (orientation:landscape){.fdw .fdcard{max-height:94dvh;overflow:auto}.fdw .frag{zoom:.68}.qletter .qlimg{aspect-ratio:auto;height:13dvh;background-position:center 60%}.encw .pcard{max-width:640px}}
@media(max-width:480px),(max-height:500px){body:has(.shipv .svin) #jv-layout-open{visibility:hidden}.jv-qdetail header{flex-wrap:nowrap!important;gap:4px}}
.rcmh .sil.big{margin:0}
@media(max-width:480px),(max-height:500px){.smenu .pcard{max-width:600px!important;max-height:94dvh!important}.smenu .smhd{flex-wrap:wrap;gap:2px 6px}.smenu .smhd>:is(b,small,span){flex:none}.smenu .pcard p{margin:3px 0}.smenu .pcard small{line-height:1.35}.smenu .pcard .row{margin:2px 0;gap:4px!important}.smenu .pcard .row .btn{min-height:40px;margin:2px;padding-top:4px;padding-bottom:4px}}
@media(max-height:500px) and (orientation:landscape){#stoneW .big{margin:4px 0!important;padding:6px!important}#stoneW .big img{width:78px!important;height:104px!important}#stoneW .row{margin-top:2px!important}}
#jv-comp-dismiss-dialog>.jv-fs-modal-row{float:none;position:absolute;right:6px;top:10px;margin:0}#jv-comp-dismiss-dialog header{padding-right:46px}
/* 해전 가로 화면: 확대·회전 단추가 전장 윗줄의 배와 칸을 덮지 않게 오른쪽 아래 명령 단추 위로 옮긴다 */
@media(max-height:480px) and (orientation:landscape){body #navw.scr .nZoom{top:auto;left:auto;right:max(8px,env(safe-area-inset-right));bottom:calc(var(--nbtns-h,42px) + 14px)}}
/* 필살 단추: 가로 화면에서는 배치 단추 왼쪽에, 세로 화면에서는 확대 단추 줄 아래에 한 줄로 놓아 서로 덮지 않게 한다 */
@media(max-height:480px) and (orientation:landscape){body #navw.scr .nlegend{right:calc(max(8px,env(safe-area-inset-right)) + 52px)}}
/* 필살 단추가 옮겨 간 만큼 전투 알림 줄의 폭을 다시 맞춘다. 창이 떠 있을 때는 배치 단추가 숨으므로 오른쪽 끝으로 */
@media(max-height:480px) and (orientation:landscape){body #navw.scr.on:has(.nlegend:not([hidden])) .nlog{left:auto;right:calc(max(8px,env(safe-area-inset-right)) + 178px);max-width:min(420px,46vw)}body #navw.scr:has(#nPop .npop) .nlegend{right:max(8px,env(safe-area-inset-right))}}
@media(max-width:480px) and (orientation:portrait){body #navw.scr.on:has(.nlegend:not([hidden]) #nLegendGauge:not(:empty)) .nlog{left:58px;right:8px;max-width:none}}
@media(max-width:480px) and (orientation:portrait){body #navw.scr .nlegend{top:calc(max(158px,18%) + 38px);width:200px;grid-template-columns:1fr auto;align-items:center;padding:7px 11px}body #navw.scr .nlegend #nLegendBtn{padding:2px 10px}body #navw.scr .nlegend #nLegendGauge{min-width:80px}}
/* 해전 알림 글이 떠 있는 동안에도 그 밑의 단추와 칸을 누를 수 있게 한다 */
body:has(#navw.on) #toast{pointer-events:none!important}
/* 해전 중 「멈췄나요?」가 배의 내구·선원 표시를 덮지 않게 한다 */
@media(max-width:360px) and (orientation:portrait){body #navw.scr.on .nlog{font-size:11px;line-height:1.2;padding-top:2px;padding-bottom:2px}}
body:has(#navw.on) #jvSOS{bottom:auto;top:30%}
@media(max-width:480px) and (orientation:portrait){body:has(#navw.on) #jvSOS{top:calc(max(158px,18%) + 92px)}}
@media(max-height:480px) and (orientation:landscape){body:has(#navw.on) #jvSOS{top:46px}}
`;
document.head.append(s);
let last='';const fit=()=>{const e=document.getElementById('hudTL');if(!e)return;const r=e.getBoundingClientRect(),v=r.height&&r.bottom<innerHeight*.45?Math.round(r.bottom+5)+'px':'0px';if(v!==last){last=v;document.documentElement.style.setProperty('--jv-sea-top',v);}};
if(window.ResizeObserver){const o=new ResizeObserver(fit);for(const id of ['hudL','hudTL']){const e=document.getElementById(id);if(e)o.observe(e);}}
addEventListener('resize',fit);fit();
})();
