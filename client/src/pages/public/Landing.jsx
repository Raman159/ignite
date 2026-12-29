import React, { useEffect, useRef, useState } from "react";
import "../../styles/index.css";

// Custom styling for the exact Ignite artwork, responsive designs and animations.
// Tailwind layout utilities are directly on the elements below.
const LANDING_STYLES = String.raw`
/* ------------------------------------------------------------------
   Ignite homepage. Brand tokens match the live site.
------------------------------------------------------------------- */
@font-face{font-family:"Bagel Fat One";src:url(/assets/fonts/bagel-fat-one-latin-400-normal.woff2) format("woff2");font-display:swap}
@font-face{font-family:"Instrument Sans";src:url(/assets/fonts/instrument-sans-latin-wght-normal.woff2) format("woff2");font-weight:400 700;font-display:swap}
:root{
  color-scheme:light;
  --cream:#F3EFE4;--paper:#FFFCF3;--blue:#1F3FD0;--navy:#141868;--pink:#FF5A96;--yellow:#FFD83B;
  --gut:clamp(20px,4vw,48px);--sec:clamp(84px,9vw,136px);
  --disp:"Bagel Fat One","Arial Rounded MT Bold",system-ui,sans-serif;--sans:"Instrument Sans",system-ui,sans-serif;
  --spring:cubic-bezier(.34,1.5,.5,1);--out:cubic-bezier(.2,.8,.2,1);
}
*,*::before,*::after{box-sizing:border-box}
html{overflow-x:clip;scroll-behavior:smooth;scroll-padding-top:88px;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--cream);color:var(--navy);font:400 17px/1.6 var(--sans);overflow-x:clip;-webkit-font-smoothing:antialiased}
h1,h2,h3,h4,p,ul,ol,figure{margin:0;padding:0}ul,ol{list-style:none}
img,video,svg{display:block;}img,video{max-width:100%}
a{color:inherit;text-decoration:none}button{font:inherit;color:inherit;cursor:pointer;}
:focus-visible{outline:3px solid var(--navy);outline-offset:3px;border-radius:8px}
h1,h2,h3,h4{font-family:var(--disp);font-weight:400;color:var(--blue);text-wrap:balance}
h2{font-size:clamp(38px,5vw,68px);line-height:1.02;letter-spacing:-.005em}
.wrap{max-width:calc(1240px + var(--gut)*2);margin-inline:auto;padding-inline:var(--gut)}
.sec{padding-block:var(--sec)}
.lede{font-size:clamp(17px,1.35vw,19px);line-height:1.6;max-width:34em}
.ic{width:1.15em;height:1.15em;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;}
.spark{width:1.3em;height:1.3em;overflow:visible}
.sp-o{fill:var(--sf,var(--yellow));stroke:var(--ss,var(--blue));stroke-width:var(--sw,6);stroke-linejoin:round;paint-order:stroke}
.sp-i{fill:var(--si,var(--paper))}
.skip{background:var(--yellow);padding:10px 16px}.skip:focus{top:12px}
.ph-note{font-size:14px;line-height:1.45;color:#4a4d86}
.ph-note.center{text-align:center;margin-top:48px}

/* pills + buttons */
.pill{border:2px solid var(--blue);padding:7px 17px;font-weight:600;font-size:15px;line-height:1.4;background:var(--cream)}
.pill.yellow{background:var(--yellow)}
.pill .spark{--sf:var(--pink);--si:var(--pink);--sw:5;width:18px;height:18px;margin-left:-4px}
.btn{padding:0 26px;border:2px solid var(--blue);background:var(--blue);color:var(--paper);font-weight:600;font-size:16px;box-shadow:4px 5px 0 var(--pink);transition:transform .18s var(--spring),box-shadow .18s var(--spring),background .2s,color .2s}
.btn .ic{transition:transform .3s var(--spring)}
.btn.ghost{background:var(--cream);color:var(--blue)}
.btn.yel{background:var(--yellow);color:var(--navy);box-shadow:4px 5px 0 var(--blue)}
.btn.sm{min-height:44px;padding:0 19px;font-size:15px;box-shadow:3px 4px 0 var(--pink)}
.btn.lg{min-height:66px;padding:0 38px;font-size:20px;box-shadow:6px 7px 0 var(--pink)}
.btn:active{transform:translate(4px,5px) scale(.985);box-shadow:0 0 0 var(--pink)}
@media(hover:hover){
  .btn:hover{transform:translate(-2px,-3px);box-shadow:7px 9px 0 var(--pink)}
  .btn.yel:hover{box-shadow:7px 9px 0 var(--blue)}.btn.ghost:hover{background:var(--yellow)}
  .btn:hover .ic{transform:translate(3px,-3px)}
  .btn:active{transform:translate(4px,5px) scale(.985);box-shadow:0 0 0 var(--pink)}
}
.link{font-weight:600;color:var(--blue);background:linear-gradient(var(--pink),var(--pink)) 0 calc(100% - 6px)/100% 3px no-repeat;transition:background-size .35s var(--out)}
.link .ic{transition:transform .3s var(--spring)}
@media(hover:hover){.link:hover{background-size:45% 3px}.link:hover .ic{transform:translate(3px,-3px)}}
.round{border-radius:50%;border:2px solid var(--blue);background:var(--cream);color:var(--blue);box-shadow:3px 4px 0 var(--pink);transition:transform .18s var(--spring),box-shadow .18s,background .2s}
.round .ic{width:22px;height:22px}.round:active{transform:translate(3px,4px);box-shadow:0 0 0 var(--pink)}
.round[disabled]{opacity:.35;box-shadow:none;cursor:default}
@media(hover:hover){.round:not([disabled]):hover{background:var(--yellow)}}

/* hand-drawn underline */
.ul{display:inline-block;isolation:isolate}
.ul>svg{position:absolute;left:-1%;bottom:-.17em;width:102%;height:.24em;overflow:visible;z-index:-1}
.ul>svg path{fill:none;stroke:var(--yellow);stroke-width:11;stroke-linecap:round;vector-effect:none;stroke-dasharray:1;stroke-dashoffset:0}
.js .ul>svg path{stroke-dashoffset:1;transition:stroke-dashoffset 1s .25s var(--out)}
.js .in .ul>svg path,.js .ul.in>svg path{stroke-dashoffset:0}

/* header */
.site-head{background:var(--cream);border-bottom:2px solid var(--blue)}
.head-row{grid-template-columns:1fr auto 1fr}
.brand{font-weight:700;font-size:27px;letter-spacing:-.045em;color:var(--blue);line-height:1}
.brand i,.wm i{font-style:normal;color:var(--pink)}.brand img{width:33px;height:auto}
.nav{font-weight:600}
.nav a{position:relative;padding:10px 0}
.nav a::after{content:"";position:absolute;left:0;right:0;bottom:4px;height:3px;border-radius:3px;background:var(--pink);transform:scaleX(0);transform-origin:0 50%;transition:transform .3s var(--out)}
.nav a:hover::after,.nav a:focus-visible::after{transform:scaleX(1)}
.menu-btn{border:2px solid var(--blue);border-radius:50%;background:var(--yellow);color:var(--blue);padding:0}

/* hero */
.hero{padding-block:clamp(28px,3.6vw,52px) clamp(56px,6vw,88px)}
.hero-grid{grid-template-columns:minmax(0,1.08fr) minmax(0,1fr);gap:clamp(24px,3.5vw,56px);}
h1{font-size:clamp(46px,6.15vw,94px);line-height:1.02;margin:0 0 22px;letter-spacing:-.005em;text-shadow:.055em .045em 0 var(--pink)}
h1>span{display:block;width:max-content;max-width:100%;white-space:nowrap;}
h1 .ul{display:block;}h1 .ul>svg{bottom:-.13em;height:.2em}
.hero .lede{max-width:31em}
.community{font-size:15px;line-height:1.4}
.community b{display:block;font-size:17px;font-weight:600}.faces img{width:46px;height:46px;border-radius:50%;border:2px solid var(--blue);background:var(--cream)}.faces img+img{margin-left:-13px}

.hero-art{container-type:inline-size;margin-inline:auto}
.hero-art .ph-note{text-align:center;margin-top:3cqw}
.collage{aspect-ratio:1;font-size:clamp(11px,2.55cqw,16px)}
.lay{transform:translate3d(calc(var(--mx,0)*var(--d)*1px),calc(var(--my,0)*var(--d)*1px),0);will-change:transform}
.collage>.lay:first-child{inset:0}
.dots{width:44%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,var(--c) 32%,transparent 36%) 0 0/2.6cqw 2.6cqw;-webkit-mask:radial-gradient(circle,#000 20%,transparent 70%);mask:radial-gradient(circle,#000 20%,transparent 70%)}
.pink-dots{--c:var(--pink)}.blue-dots{--c:var(--blue)}
.dots.a{left:-9%;top:24%}.dots.b{right:-8%;bottom:16%}
.arch{left:18.5%;width:63%;top:15%;bottom:4%;border:3px solid var(--blue);border-radius:999px 999px 8px 8px;background:var(--pink);}
.arch::after{content:"";position:absolute;inset:0;background:radial-gradient(circle,var(--blue) 30%,transparent 34%) 0 0/2.1cqw 2.1cqw;-webkit-mask:linear-gradient(transparent 35%,#000 130%);mask:linear-gradient(transparent 35%,#000 130%)}
.figure{left:8.5%;bottom:4.4%;width:83%;height:auto;aspect-ratio:1000/1080;clip-path:inset(-10% -10% 0 -10%)}
.vcard{width:21.5%;aspect-ratio:9/16}
.vcard>.float{height:100%;border:3px solid var(--blue);border-radius:3cqw;overflow:hidden;background:var(--yellow);box-shadow:.9cqw 1.1cqw 0 var(--blue)}
.vcard video{width:100%;height:100%;object-fit:cover;}
.v1{left:-2%;bottom:3%;rotate:-7deg}.v2{right:-3%;bottom:9%;rotate:6deg}
.vplay{left:50%;top:auto;bottom:6%;translate:-50% 0;width:3.1em;height:3.1em;border-radius:50%;background:var(--paper);border:2px solid var(--blue);color:var(--blue)}
.vplay .ic{fill:currentColor;width:1.2em;height:1.2em;margin-left:.15em}
.float{animation:float var(--t,7s) var(--dl,0s) ease-in-out infinite}
@keyframes float{0%,100%{transform:translateY(-1.1cqw) rotate(-.7deg)}50%{transform:translateY(1.1cqw) rotate(.8deg)}}
.note{left:-6%;top:9%}
.note-in,.prof-in,.over{display:flex;align-items:center;gap:.75em;background:var(--paper);border:2px solid var(--blue);border-radius:1.15em;padding:.7em .95em .7em .7em;line-height:1.3;box-shadow:.3em .35em 0 var(--yellow)}
.note-in b,.prof-in b,.over b{display:block;font-weight:700}
.note-ic{width:2.6em;height:2.6em;border-radius:50%;background:var(--pink);border:2px solid var(--blue);color:var(--navy);}
.prof{left:39%;bottom:-1.5%}.prof-in{box-shadow:.3em .35em 0 var(--pink);padding-right:1.1em}
.prof-in img{width:2.9em;height:2.9em;border-radius:50%;border:2px solid var(--blue)}.prof-in .spark{width:1.7em;height:1.7em;margin-left:.3em}
.burst{right:-6%;top:-3%;width:23%;aspect-ratio:1}
.burst-in{rotate:9deg;}
.burst-in svg{position:absolute;inset:0;overflow:visible;animation:spin 48s linear infinite}
.burst-shape{fill:var(--yellow);stroke:var(--blue);stroke-width:4.5;stroke-linejoin:round}
.burst-in b{position:relative;font:400 2.75cqw/1.04 var(--disp);color:var(--blue);text-align:center;}
@keyframes spin{to{transform:rotate(1turn)}}
.hand{overflow:visible}.hand path{fill:none;stroke:var(--blue);stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:0}
.js .hand path{stroke-dashoffset:1;transition:stroke-dashoffset .8s .9s var(--out)}.js .hand path+path{transition-delay:1.5s;transition-duration:.35s}
.js .in .hand path,.js .hand.in path{stroke-dashoffset:0}
.hand.h1{left:9%;top:24%;width:11%}.hand.h2{right:3%;top:27%;width:8.5%;rotate:14deg;scale:1 1}
.collage>.spark{position:absolute;--sw:7;animation:twinkle 4.5s ease-in-out infinite}
.collage>.s1{width:7%;height:7%;left:-1%;top:30%}.collage>.s2{width:4.5%;height:4.5%;left:46%;top:-2%;--sf:var(--pink);animation-delay:-1.5s}.collage>.s3{width:5%;height:5%;left:28%;bottom:-3%;--sf:var(--pink);animation-delay:-3s}
@keyframes twinkle{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(.72) rotate(22deg)}}
.doodle{aspect-ratio:1;color:var(--blue)}.doodle .ic{width:100%;height:100%;stroke-width:1.9}
.d1{width:7%;left:6%;top:49%;rotate:-12deg}.d1 .ic{fill:var(--yellow)}
.d2{width:6%;right:-3.5%;top:45%;rotate:12deg}.d2 .ic{fill:var(--pink)}
.d3{width:6.5%;left:1%;top:-1%;rotate:-8deg}.d3 .ic{fill:var(--yellow)}

/* marquee */
.marquee{width:104%;margin-left:-2%;rotate:-1.6deg;background:var(--yellow);border-block:2px solid var(--blue)}
.marquee-in{width:max-content;animation:slide 38s linear infinite;padding-block:14px 15px}
.marquee-in>div{display:flex;align-items:center;flex:none;}
.marquee-in span{font:400 clamp(26px,3vw,42px)/1 var(--disp);color:var(--blue);text-transform:uppercase}
.marquee-in .spark{width:clamp(26px,2.8vw,38px);height:clamp(26px,2.8vw,38px);margin-inline:clamp(18px,2vw,30px);--sf:var(--pink)}
.marquee-in .spark:nth-of-type(even){--sf:var(--paper)}
@keyframes slide{to{transform:translateX(-50%)}}
.marquee:hover .marquee-in{animation-play-state:paused}

/* strip */
.strip{background:var(--blue);color:#E9ECFF;padding:66px 0 40px}
.strip-row{grid-template-columns:repeat(3,1fr)}
.strip-row>div{padding-inline:32px;border-left:2px dashed #8295F0}.strip-row>div:first-child{padding-left:0;border:0}
.strip h3{color:var(--yellow);font-size:clamp(21px,2vw,27px);line-height:1.15}

/* creators */
.people{padding-bottom:clamp(64px,7vw,104px);overflow:clip}
.people-head,.films-head{display:flex;justify-content:space-between;align-items:flex-end;gap:24px}
.people-head h2,.films-head h2{max-width:12.5em}
.fbtn{padding:0 19px;border:2px solid var(--blue);background:transparent;color:var(--blue);font-weight:600;font-size:16px;transition:background .2s,color .2s,transform .18s var(--spring),box-shadow .18s}
.fbtn[aria-pressed=true]{background:var(--blue);color:var(--paper);box-shadow:3px 4px 0 var(--pink)}
.fbtn:active{transform:translate(2px,3px)}
@media(hover:hover){.fbtn:not([aria-pressed=true]):hover{background:var(--yellow)}}
.rail{--edge:max(var(--gut),calc((100vw - 1240px)/2));overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding-inline:var(--edge);padding:34px var(--edge) 34px;scrollbar-width:none;overscroll-behavior-x:contain}
.rail::-webkit-scrollbar{display:none;}
.rail>li{flex:0 0 clamp(232px,21.5vw,288px);scroll-snap-align:start;min-width:0}
.rail>li:nth-child(even) .pic{margin-top:22px}
.pic{aspect-ratio:4/5;border:2px solid var(--blue);background:var(--yellow);box-shadow:6px 7px 0 var(--blue);transition:transform .45s var(--spring),box-shadow .3s}
.pic img,.pic video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
.pic video{opacity:0;transition:opacity .3s}.live .pic video.ready{opacity:1}
.tag{background:var(--paper);border:2px solid var(--blue);font-size:13px;font-weight:600;line-height:1;padding:6px 11px;color:var(--navy)}
.view{border:2px solid var(--blue);background:var(--yellow);color:var(--navy);font-weight:600;transition:transform .4s var(--spring),opacity .2s,background .2s}
.view:hover{background:var(--paper)}
@media(hover:hover){.view{transform:translateY(80px);opacity:0}
  .card:hover .pic,.card:focus-within .pic{transform:rotate(-1.8deg) translateY(-6px);box-shadow:9px 11px 0 var(--pink)}
  .rail>li:nth-child(even) .card:hover .pic,.rail>li:nth-child(even) .card:focus-within .pic{transform:rotate(1.8deg) translateY(-6px)}
  .card:hover .view,.card:focus-within .view{transform:none;opacity:1}}
.meta{line-height:1.35}
.meta b{display:block;white-space:nowrap;font:400 20px/1.2 var(--disp);color:var(--blue)}
.meta .plat{display:inline-flex;align-items:center;gap:5px;font-size:14px;font-weight:600;white-space:nowrap;padding-top:3px}
.joincard{aspect-ratio:4/5;border:2px dashed var(--blue);padding:26px}
.joincard b{font:400 clamp(26px,2.3vw,32px)/1.06 var(--disp);color:var(--blue)}
.joincard .spark{width:58px;height:58px;--sw:5}
.rail.filtered>li.j{flex:1 1 300px;max-width:none}.rail.filtered .joincard{aspect-ratio:auto;height:auto;min-height:100%}
.pop{animation:pop .5s var(--spring) both;animation-delay:calc(var(--i)*45ms)}
@keyframes pop{from{opacity:0;transform:translateY(22px) scale(.95)}}

/* brands */
.brands{border-block:2px solid var(--blue);padding-block:clamp(40px,4.5vw,64px) 24px}
.brands-row{grid-template-columns:minmax(0,.8fr) minmax(0,2.2fr);gap:clamp(24px,5vw,80px);}
.brands h2{font-size:clamp(28px,2.9vw,40px)}
.brands ul{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:clamp(12px,2vw,28px);align-items:center;}
.brands li{display:flex;flex-direction:column;align-items:center;gap:10px;font-size:14px;font-weight:600;color:var(--blue);text-align:center;line-height:1.2}
.logo-real{height:clamp(68px,6vw,88px);background:none}


/* platform */.intro h2{margin:20px 0 18px}.intro.mid{margin-inline:auto;text-align:center;}.intro.mid .lede{margin-inline:auto}
.feat{grid-template-columns:minmax(0,1fr) minmax(0,1.18fr);gap:clamp(32px,6vw,96px);}
.intro+.feat{margin-top:clamp(40px,5vw,72px)}
.flip .feat-copy{order:2}.feat.flip{grid-template-columns:minmax(0,1.18fr) minmax(0,1fr)}
.feat h3{font-size:clamp(30px,3.5vw,48px);line-height:1.05;margin:18px 0 14px}.feat-copy p:not(.pill){max-width:30em;margin-bottom:16px}
.trail{height:auto;overflow:visible;margin-block:-6px}
.trail path{fill:none;stroke:var(--blue);stroke-width:5;stroke-linecap:round;stroke-dasharray:.1 15}
.trail-spark{--sw:7}
.stage{container-type:inline-size;aspect-ratio:1.18;font-size:clamp(11.5px,2.35cqw,15px);line-height:1.35;user-select:none}
.stage>*{font-size:clamp(11.5px,2.55cqw,15.5px)}
.stage-arch{left:24%;width:52%;border:3px solid var(--blue);border-radius:999px 999px 8px 8px;background:var(--sc);}
.stage-arch::after{content:"";position:absolute;inset:0;background:radial-gradient(circle,var(--dc,var(--blue)) 30%,transparent 34%) 0 0/2cqw 2cqw;-webkit-mask:linear-gradient(15deg,#000,transparent 75%);mask:linear-gradient(15deg,#000,transparent 75%)}
.pinkish{--sc:var(--pink)}.yellowish{--sc:var(--yellow);--dc:var(--pink)}.bluish{--sc:var(--blue);--dc:var(--pink)}
.win{background:var(--paper);border:2px solid var(--blue);border-radius:1.5em;padding:1.15em;box-shadow:0 .9em 2em -.8em rgba(20,24,104,.32)}
.w-disc{left:5%;width:80%;top:21%}.w-camp{left:19%;width:62%;top:9%}.w-chat{left:17%;width:66%;top:4%}
.win-bar{gap:.6em;border:2px solid var(--blue);padding:.6em 1em;min-height:3em}.caret{height:1.2em;background:var(--pink);animation:blink 1s steps(2) infinite}@keyframes blink{50%{opacity:0}}
.chips{gap:.5em;margin-block:.85em}
.chip{border:1.5px solid var(--blue);padding:.35em .9em;font-weight:600;color:var(--blue);transition:background .25s,color .25s}
.chip.icon{padding:.35em .6em;margin-left:auto}.chip.on{background:var(--blue);color:var(--paper)}
.people-grid{grid-template-columns:repeat(3,1fr);gap:.8em}
.pcard{border:1.5px solid var(--blue);border-radius:1em;padding:.75em;transition:opacity .4s,transform .4s var(--spring),box-shadow .3s,background .3s}
.pcard img{width:100%;aspect-ratio:1.08;object-fit:cover;object-position:50% 60%;border-radius:.6em;margin-bottom:.6em}
.pcard b{display:block;font-weight:700;white-space:nowrap;}.pcard span{font-size:.9em}
.short{right:.5em;top:.5em;width:2.3em;height:2.3em;border-radius:50%;background:var(--paper);border:1.5px solid var(--blue);color:var(--blue);transition:transform .3s var(--spring)}
.short .ic{transition:fill .2s}
.f1 .dimmable{opacity:.32}.f1 .hit{transform:translateY(-.4em) scale(1.04);box-shadow:.25em .3em 0 var(--yellow)}
.f2 .short{transform:scale(1.18)}.f2 .short .ic{fill:var(--pink)}
.over{transition:opacity .35s,transform .55s var(--spring)}
.over img{width:2.7em;height:2.7em;border-radius:50%;border:2px solid var(--blue)}
.tick{width:1.9em;height:1.9em;border-radius:50%;background:var(--blue);color:var(--paper);margin-left:.4em}
.o-short{right:-1%;bottom:8%;box-shadow:.3em .35em 0 var(--pink)}
.o-apps{right:-2%;gap:.6em;padding:1em 1.2em;box-shadow:.3em .35em 0 var(--pink)}.stack img+img{margin-left:-.7em}.stack img{background:var(--cream)}
.mini-link{font-weight:700;color:var(--blue);text-decoration:underline;text-decoration-color:var(--pink);text-decoration-thickness:2px;text-underline-offset:3px}
.js .o-short,.js .o-apps{opacity:0;transform:translateY(1.5em) scale(.9) rotate(3deg)}
.js .f2 .o-short,.js .f3 .o-apps{opacity:1;transform:none}
.win-title{gap:.7em;padding-bottom:.8em;border-bottom:1.5px solid #BFC8F2;margin-bottom:.8em}
.win-title b{font:400 1.3em/1.1 var(--disp);color:var(--blue)}.win-title img{width:2.4em;height:2.4em;border-radius:50%;border:2px solid var(--blue)}
.state{margin-left:auto;font-size:.88em;font-weight:600;padding:.25em .8em;background:#E3E7FB;color:var(--navy);transition:background .3s;}
.fl{font-weight:600;margin-top:.7em}
.field{border:1.5px solid var(--blue);border-radius:.8em;padding:.6em .8em;min-height:2.9em;margin-top:.35em}
.w-camp .chips{margin-block:.4em .2em}
.deliv{gap:.6em;margin-top:.4em}.deliv span{display:flex;align-items:center;gap:.4em;background:var(--cream);border-radius:.7em;padding:.5em .8em;font-weight:600}.deliv .addd{border:1.5px dashed var(--blue);background:none}
.mini-btn{gap:.4em;border:2px solid var(--blue);background:var(--blue);color:var(--paper);font-weight:600;padding:.6em 1.2em;transition:background .25s,color .25s,transform .15s}
.mini-btn.plain{background:transparent;color:var(--blue)}.mini-btn u{text-decoration:none}
.c-publish{margin-top:1em}.f2 .c-publish{background:var(--yellow);color:var(--navy)}.f2 .w-camp .state{background:var(--yellow)}
.press{transform:scale(.94)!important}
.msgs{gap:.6em;min-height:13.6em}
.m{max-width:82%;padding:.65em 1em;border-radius:1.2em;transition:opacity .3s,transform .45s var(--spring)}
.me{align-self:flex-end;background:var(--blue);color:var(--paper);border-bottom-right-radius:.3em}.them{align-self:flex-start;background:var(--yellow);border-bottom-left-radius:.3em}
.typing{gap:.3em;padding:.9em 1em}.typing i{width:.45em;height:.45em;border-radius:50%;background:var(--navy);animation:tdot 1s infinite}.typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}
@keyframes tdot{30%{transform:translateY(-.35em)}60%{transform:none}}
.js .m2,.js .m3,.js .typing{opacity:0;transform:translateY(1em) scale(.92)}
.js .f2 .m2,.js .f3 .m3,.js .f4 .typing{opacity:1;transform:none}
.bottom{margin-top:.8em;color:var(--blue)}.ghosted{color:#4a4d86}
.o-req{bottom:-3%;padding:1em 1.2em 1em 1em}.o-req div>span:not(.mini-btn){display:block;}
.req-btns{gap:.5em;margin-top:.7em}.f1 .c-accept{background:var(--pink);color:var(--navy)}
.cursor{width:clamp(20px,5cqw,30px);height:auto;aspect-ratio:28/32;transform:translate(var(--cx,45cqw),var(--cy,75cqw));transition:transform .85s cubic-bezier(.5,.1,.2,1);filter:drop-shadow(0 3px 4px rgba(20,24,104,.25))}
.cursor::after{content:""}

/* films */
.films{padding-top:clamp(24px,4vw,56px);overflow:clip}
.film-row{grid-template-columns:repeat(5,minmax(0,1fr));gap:clamp(14px,1.7vw,24px);max-width:calc(1240px + var(--gut)*2);margin:48px auto 0;padding:0 var(--gut) 64px;align-items:start}
.film-row li:nth-child(2){margin-top:64px}.film-row li:nth-child(3){margin-top:20px}.film-row li:nth-child(4){margin-top:88px}.film-row li:nth-child(5){margin-top:36px}
.film{padding:0;border:2px solid var(--blue);background:var(--yellow);aspect-ratio:9/16;transition:transform .45s var(--spring),box-shadow .3s}
.film img,.film video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}.film video{opacity:0;transition:opacity .3s}.live .film video.ready{opacity:1}
.pbtn{border-radius:50%;background:var(--paper);border:2px solid var(--blue);color:var(--blue);transition:transform .35s var(--spring),background .2s}
.pbtn .ic{fill:currentColor;margin-left:3px}
@media(hover:hover){.film:hover{transform:rotate(-1.5deg) translateY(-6px);box-shadow:8px 10px 0 var(--pink)}li:nth-child(even) .film:hover{transform:rotate(1.5deg) translateY(-6px);box-shadow:8px 10px 0 var(--yellow)}.film:hover .pbtn{transform:scale(1.12);background:var(--yellow)}}
.film:active{transform:scale(.98)}
.film-row p{font:400 clamp(18px,1.6vw,22px)/1.15 var(--disp);color:var(--blue);margin-top:14px}
dialog{border:3px solid var(--blue);border-radius:30px;padding:0;background:var(--cream);width:min(92vw,390px);box-shadow:10px 12px 0 var(--pink);overflow:visible}
dialog::backdrop{background:rgba(20,24,104,.72)}
dialog video{width:100%;aspect-ratio:9/16;max-height:74vh;object-fit:cover;border-radius:27px 27px 0 0}
dialog p{font:400 22px/1.2 var(--disp);color:var(--blue);padding:16px 22px 18px}
dialog .round{position:absolute;right:-14px;top:-18px;z-index:2;background:var(--yellow)}
dialog[open]{animation:pop .4s var(--spring)}

/* for creators */
.stagepink{background:var(--pink) radial-gradient(circle,rgba(31,63,208,.28) 1.3px,transparent 1.8px) 0 0/18px 18px;border-block:2px solid var(--blue);padding-block:clamp(72px,8vw,120px)}
.cr-grid{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:clamp(32px,6vw,96px);}
.stagepink h2{margin:20px 0 18px;max-width:9.5em}
.ticks{margin:30px 0 34px}
.ticks li{display:flex;align-items:center;gap:13px;border:2px solid var(--blue);border-radius:99px;background:var(--cream);padding:10px 20px;font-weight:600;transition:transform .35s var(--spring)}
.ticks .spark{--sf:var(--pink);--si:var(--pink);--sw:5;width:20px;height:20px}
@media(hover:hover){.ticks li:hover{transform:translateX(10px)}}
.cr-art{aspect-ratio:.94;margin-inline:auto;container-type:inline-size}
.cr-art .arch{left:12%;width:76%;top:12%;bottom:0;background:var(--yellow)}
.cr-art>img{position:absolute;left:-2%;bottom:3px;width:104%;height:auto}
.oppo{right:-1%;bottom:7%;rotate:4deg;background:var(--yellow);border:2px solid var(--blue);padding:16px 20px;box-shadow:5px 6px 0 var(--blue);line-height:1.3}
.oppo span{font-size:15px}.oppo b{display:block;font:400 21px/1.08 var(--disp);margin-top:4px}
.hand.h3{right:0;top:12%;width:16%}

/* steps */
.step-row{grid-template-columns:repeat(3,1fr)}
.step-row li{position:relative;border:3px solid var(--blue);border-radius:30px;padding:60px 28px 34px;transition:transform .4s var(--spring),box-shadow .3s}
.step-row .y{background:var(--yellow)}.step-row .p{background:var(--pink)}
.step-row li>.ic{position:absolute;right:26px;top:24px;width:28px;height:28px;color:var(--blue)}
.step-row h3{font-size:clamp(24px,2.3vw,31px);line-height:1.1;margin-bottom:8px}
.num{border-radius:50%;background:var(--blue);color:var(--paper);font:400 28px/1 var(--disp);border:3px solid var(--blue);box-shadow:inset 0 0 0 3px var(--cream)}
@media(hover:hover){.step-row li:hover{transform:translateY(-6px) rotate(-.6deg);box-shadow:7px 8px 0 var(--blue)}}

/* finale */
.finale{background:var(--yellow) radial-gradient(circle,rgba(255,90,150,.42) 1.4px,transparent 1.9px) 0 0/18px 18px;border-top:2px solid var(--blue);padding-block:clamp(72px,8vw,120px) clamp(96px,10vw,150px);overflow:clip}
.finale h2{font-size:clamp(58px,10.6vw,164px);line-height:.95;margin:26px 0 .3em;text-shadow:.05em .042em 0 var(--pink)}
.finale h2 span{display:block;}.finale .lede{margin-inline:auto;font-weight:500}.finale .btns{justify-content:center;gap:22px;margin-top:36px}
.finale .pill{position:relative;}
.cut{width:clamp(110px,14vw,200px);aspect-ratio:.86;border:3px solid var(--blue);border-radius:999px 999px 8px 8px;background:var(--bgc);transition:transform .5s var(--spring)}
.cut img{position:absolute;left:-22%;bottom:0;width:144%;max-width:none;clip-path:inset(-20% -20% 0 -20%)}
.cut::before{content:"";position:absolute;inset:0;border-radius:inherit}
.k1{--bgc:var(--pink);rotate:-8deg}.k2{--bgc:var(--blue);top:9%;rotate:7deg}.k3{--bgc:var(--cream);left:4%;rotate:5deg}
@media(hover:hover){.cut:hover{transform:rotate(-5deg) scale(1.04)}}
.finale .spark{position:absolute;--sf:var(--pink);--sw:5;animation:twinkle 5s ease-in-out infinite}
.f1.spark{width:70px;height:70px;right:9%;top:53%}.f2.spark{width:38px;height:38px;left:15%;top:47%;--sf:var(--paper)!important;animation-delay:-2s}.f3.spark{width:92px;height:92px;right:10%;bottom:6%;--sf:var(--paper)!important;animation-delay:-3.4s}

/* footer */
.foot{background:var(--blue);color:#E9ECFF;padding-top:clamp(56px,6vw,84px);overflow:clip}
.foot-grid{grid-template-columns:1.5fr 1fr 1fr 1fr}
.boxed{background:var(--cream);padding:13px 18px}
.foot-grid p{max-width:19em}
.foot h4{color:var(--yellow);font-size:22px;line-height:1.2;margin-bottom:12px}
.foot nav a,.touch a,.touch p{display:flex;align-items:center;gap:12px;min-height:40px}
.foot nav a:hover,.touch a:hover{color:var(--yellow)}.touch .ic{color:var(--yellow)}.gs{font-weight:600;color:var(--yellow)}.soc a{display:grid;place-items:center;width:46px;height:46px;border:2px solid #E9ECFF;border-radius:50%;transition:background .2s,color .2s,transform .3s var(--spring)}.soc a:hover{background:var(--yellow);border-color:var(--yellow);color:var(--blue);transform:rotate(-8deg)}
.foot-cta{border:2px dashed #8295F0;padding:32px}
.foot-cta h4{color:var(--cream);font-size:clamp(24px,2.3vw,30px);margin-bottom:4px}.foot-cta .btn{box-shadow:4px 5px 0 var(--pink);border-color:var(--cream)}
.wordmark{margin-top:clamp(40px,5vw,72px);height:41vw;overflow:visible;}
.wm{font:700 36.5vw/.9 var(--sans);letter-spacing:-.062em;color:var(--cream);margin-left:-.03em}
.wm-i{display:inline-block}
.wm-i .spark{position:absolute;left:50%;top:.02em;width:.27em;height:.27em;translate:-46% 0;--sf:var(--yellow);--ss:var(--blue);--sw:0;transition:transform 1s var(--spring)}
.foot:hover .wm-i .spark{transform:rotate(90deg) scale(1.06)}
.foot-end{background:var(--blue);border-top:2px solid #6E84EE;font-size:15px}
.foot-end .wrap{display:flex;justify-content:space-between;align-items:center;gap:16px;min-height:72px;flex-wrap:wrap;padding-block:12px}
#calm{background:none;border:0;text-decoration:underline;text-underline-offset:4px;min-height:44px;padding:0 10px;font-size:15px}

/* reveal (only when JS runs; elements stay visible without it) */
.js .rv{opacity:0;transform:translateY(34px) rotate(var(--r,0deg))}
.js .rv.in{opacity:1;transform:none;transition:opacity .5s var(--out),transform .8s var(--spring);transition-delay:calc(var(--i,0)*80ms)}

/* tablet */
@media(max-width:1080px){.nav{gap:26px}.brands-row{grid-template-columns:1fr}}
@media(max-width:920px){
  .head-row{grid-template-columns:1fr auto}.menu-btn{display:grid;}
  .nav{position:absolute;left:0;right:0;top:100%;background:var(--yellow);border-bottom:2px solid var(--blue);flex-direction:column;gap:0;padding:10px var(--gut) 18px;visibility:hidden;opacity:0;transform:translateY(-14px);transition:.25s var(--out)}
  .nav.open{visibility:visible;opacity:1;transform:none}.nav a{padding:13px 0;font:400 25px/1.2 var(--disp);color:var(--blue)}.nav-only{display:block;}.nav a::after{display:none;}
  .hero-grid{grid-template-columns:1fr;gap:34px}h1{font-size:clamp(44px,12.7vw,104px)}
  .hero-art{max-width:600px;padding-inline:2%}
  .feat,.feat.flip,.cr-grid{grid-template-columns:1fr;gap:36px}.flip .feat-copy{order:0}
  .features .trail{display:none;}.feat+.trail+.feat{margin-top:84px}
  .stage{max-width:620px;width:100%;margin-inline:auto}
  .film-row{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding-inline:var(--gut);scrollbar-width:none;padding-block:8px 30px}.film-row::-webkit-scrollbar{display:none;}
  .film-row li{flex:0 0 clamp(210px,32vw,270px);scroll-snap-align:start}
  .film-row li:nth-child(n){margin-top:0}.film-row li:nth-child(even){margin-top:34px}
  .step-trail{display:none;}.step-row{gap:20px}.step-row li{padding-inline:20px}
  .foot-grid{grid-template-columns:1fr 1fr}
}
@media(max-width:760px){
  .step-row{grid-template-columns:1fr;gap:54px;margin-top:80px;position:relative;}
  .step-row::before{content:"";position:absolute;left:53px;top:0;bottom:120px;border-left:5px dotted var(--blue)}
  .step-row li{background:var(--cream)}
  .strip-row{grid-template-columns:1fr;gap:22px}.strip-row>div{padding:0;border:0}
  .brands ul{grid-template-columns:repeat(3,1fr);row-gap:26px}
  .cut{position:relative;inset:auto;display:inline-block;width:29%;margin-inline:1.5%;margin-bottom:26px}.k2{top:0}
  .fin-in{display:block;}.f1.spark{right:7%;top:57%;width:44px;height:44px}.f2.spark{left:2%;top:52%}.f3.spark{display:none;}
}
@media(max-width:560px){
  body{font-size:16px}.hide-s{display:none;}
  .people-head{align-items:flex-end;}.people-head .arrows{display:none;}
  .filters{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-block:4px 8px}.filters::-webkit-scrollbar{display:none;}
  .rail{gap:18px;padding-block:24px 28px}.rail>li{flex-basis:72vw}
  .btns .btn{padding-inline:20px}.hero .btns{gap:10px;margin-top:22px;flex-wrap:nowrap;}.hero .btns .btn{flex:1;padding-inline:10px;font-size:15px;gap:6px;max-width:190px}.faces{flex:none;}.community b{font-size:16px}.community{margin-top:24px}
  .stage{aspect-ratio:.86}
  .stage>*{font-size:clamp(11px,3.35cqw,14px)}.stage-arch{left:14%;width:72%}
  .w-disc{left:0;width:97%;top:19%}.w-camp{left:4%;width:88%;top:7%}.w-chat{left:4%;width:92%;top:5%}.o-req{bottom:0}.o-apps{bottom:2%}.o-short{bottom:10%}
  .finale .btns{flex-direction:column;align-items:stretch}.btn.lg{min-height:60px}
  .foot-grid{grid-template-columns:1fr 1fr;gap:34px 20px}.foot-grid>div:first-child,.touch{grid-column:1/-1}
  .foot-cta{flex-direction:column;align-items:flex-start;padding:24px}.foot-end .wrap{flex-direction:column;align-items:flex-start;gap:4px}#calm{padding:0}
  .collage>.spark,.doodle{scale:1.15}
}

/* calm mode + reduced motion: everything lands in its finished state */
.calm *,.calm *::before,.calm *::after{animation:none!important;transition-duration:.01ms!important;transition-delay:0s!important}
.calm .marquee-in{transform:translateX(-3%)}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*::before,*::after{animation:none!important;transition:none!important}}
`;

const IGNITE = {
  categories: [
    "Fashion",
    "Food",
    "Travel",
    "Beauty",
    "Lifestyle",
    "Technology",
    "Comedy",
    "UGC",
  ],
  creators: [
    {
      name: "Creator name",
      category: "Fashion",
      platform: "Instagram",
      key: "fashion",
    },
    { name: "Creator name", category: "Food", platform: "TikTok", key: "food" },
    {
      name: "Creator name",
      category: "Travel",
      platform: "YouTube",
      key: "travel",
    },
    {
      name: "Creator name",
      category: "Beauty",
      platform: "TikTok",
      key: "beauty",
    },
    {
      name: "Creator name",
      category: "Lifestyle",
      platform: "Instagram",
      key: "lifestyle",
    },
    {
      name: "Creator name",
      category: "Technology",
      platform: "YouTube",
      key: "tech",
    },
    {
      name: "Creator name",
      category: "Comedy",
      platform: "Facebook",
      key: "comedy",
    },
    {
      name: "Creator name",
      category: "UGC",
      platform: "Instagram",
      key: "ugc",
    },
  ].map((c) => ({
    placeholder: true,
    photo: `/assets/creator-${c.key}.webp`,
    video: `/assets/creator-${c.key}.mp4`,
    profile: "/login",
    ...c,
  })),
  films: [
    { title: "Campaign video", key: "campaign" },
    { title: "Product review", key: "review" },
    { title: "Lifestyle content", key: "lifestyle" },
    { title: "Unboxing", key: "unboxing" },
    { title: "Authentic UGC", key: "ugc" },
  ].map((f) => ({
    poster: `/assets/film-${f.key}.webp`,
    video: `/assets/film-${f.key}.mp4`,
    ...f,
  })),
  /* Replace each transparent PNG in /assets/logos/ with your logo; add the corresponding brand name for image alt text. */
  partners: [
    { name: "", src: "/assets/logos/logo-1.png" },
    { name: "", src: "/assets/logos/logo-2.png" },
    { name: "", src: "/assets/logos/logo-3.png" },
    { name: "", src: "/assets/logos/logo-4.png" },
    { name: "", src: "/assets/logos/logo-5.png" },
    { name: "", src: "/assets/logos/logo-6.png" },
  ],
  join: "/register?role=ugc_creator",
};

const words = ["Create", "Connect", "Collaborate", "Inspire", "Grow"];
const platformIcon = {
  Instagram: "instagram",
  YouTube: "youtube",
  Facebook: "facebook",
  TikTok: "music-2",
};
const Icon = ({ name }) => (
  <svg className="ic flex-none" aria-hidden="true">
    <use href={`#i-${name}`} />
  </svg>
);
const Spark = () => (
  <svg className="spark flex-none" aria-hidden="true">
    <use href="#spark" />
  </svg>
);
const calmNow = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
  document.documentElement.classList.contains("calm");

function MarqueeContent() {
  return (
    <div className="marquee-in flex" aria-hidden="true" id="marquee">
      {[0, 1].map((n) => (
        <div key={n}>
          {[...words, ...words].map((word, i) => (
            <React.Fragment key={i}>
              <span>{word}</span>
              <Spark />
            </React.Fragment>
          ))}
        </div>
      ))}
    </div>
  );
}
function VideoPreview({ src }) {
  return (
    <video
      muted
      loop
      playsInline
      preload="none"
      data-src={src}
      tabIndex={-1}
      aria-hidden="true"
    />
  );
}
function stopVideo(box) {
  const video = box.querySelector("video");
  box.classList.remove("live");
  if (video) video.pause();
}
function watchVideos(scope) {
  if (!scope) return () => {};
  const controller = new AbortController();
  const { signal } = controller;
  const boxes = [...scope.querySelectorAll(".vid")];
  const hoverable = window.matchMedia("(hover: hover)").matches;
  function play(box) {
    const video = box.querySelector("video");
    if (!video || calmNow()) return;
    if (!video.getAttribute("src")) {
      video.src = video.dataset.src;
      video.addEventListener("playing", () => video.classList.add("ready"), {
        once: true,
        signal,
      });
    }
    box.classList.add("live");
    video.play().catch(() => {});
  }
  const touchObserver =
    !hoverable &&
    new IntersectionObserver(
      (entries) => {
        entries.forEach((e) =>
          e.intersectionRatio > 0.75 ? play(e.target) : stopVideo(e.target),
        );
      },
      { threshold: [0, 0.76] },
    );
  boxes.forEach((box) => {
    if (hoverable) {
      box.addEventListener("pointerenter", () => play(box), { signal });
      box.addEventListener("pointerleave", () => stopVideo(box), { signal });
      box.addEventListener("focusin", () => play(box), { signal });
      box.addEventListener("focusout", () => stopVideo(box), { signal });
    } else touchObserver.observe(box);
  });
  return () => {
    controller.abort();
    if (touchObserver) touchObserver.disconnect();
    boxes.forEach(stopVideo);
  };
}
function CreatorGallery() {
  const [category, setCategory] = useState("");
  const [arrows, setArrows] = useState({ left: false, right: true });
  const rail = useRef(null);
  const filters = useRef(null);
  const list = IGNITE.creators.filter(
    (c) => !category || c.category === category,
  );
  const updateArrows = () => {
    const el = rail.current;
    if (el)
      setArrows({
        left: el.scrollLeft >= 4,
        right: el.scrollLeft <= el.scrollWidth - el.clientWidth - 4,
      });
  };
  function step(dir) {
    const el = rail.current;
    const li = el?.querySelector("li");
    if (li)
      el.scrollBy({
        left: dir * (li.offsetWidth + 26) * 2,
        behavior: calmNow() ? "auto" : "smooth",
      });
  }
  useEffect(() => {
    const el = rail.current;
    el.scrollLeft = 0;
    updateArrows();
    const unwatch = watchVideos(el);
    window.addEventListener("resize", updateArrows);
    return () => {
      unwatch();
      window.removeEventListener("resize", updateArrows);
    };
  }, [category]);
  return (
    <section className="sec people" id="featured">
      <div className="wrap people-head w-full">
        <h2>
          Meet the{" "}
          <span className="ul relative">
            faces
            <svg
              viewBox="0 0 300 24"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path pathLength="1" d="M4 15C52 5 98 6 146 12s96 7 150-4" />
            </svg>
          </span>{" "}
          behind the content.
        </h2>
        <div className="arrows flex gap-[14px] pb-[8px]">
          <button
            type="button"
            className="round grid place-items-center w-[52px] h-[52px]"
            data-dir="-1"
            aria-label="Previous creators"
            disabled={!arrows.left}
            onClick={() => step(-1)}
          >
            <Icon name="chevron-left" />
          </button>
          <button
            type="button"
            className="round grid place-items-center w-[52px] h-[52px]"
            data-dir="1"
            aria-label="Next creators"
            disabled={!arrows.right}
            onClick={() => step(1)}
          >
            <Icon name="chevron-right" />
          </button>
        </div>
      </div>
      <div
        className="wrap filters w-full flex flex-wrap gap-[10px] mt-[32px]"
        id="filters"
        role="group"
        aria-label="Filter creators by category"
        ref={filters}
      >
        {["All", ...IGNITE.categories].map((label) => (
          <button
            key={label}
            type="button"
            className="fbtn whitespace-nowrap min-h-[44px] rounded-[99px]"
            aria-pressed={category === (label === "All" ? "" : label)}
            onClick={(e) => {
              const f = filters.current;
              if (f.scrollWidth > f.clientWidth)
                f.scrollTo({
                  left: e.currentTarget.offsetLeft - 40,
                  behavior: calmNow() ? "auto" : "smooth",
                });
              setCategory(label === "All" ? "" : label);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <ul
        className={`rail flex gap-[26px]${category ? " filtered" : ""}`}
        id="rail"
        ref={rail}
        tabIndex={0}
        aria-label="Featured creators"
        onScroll={updateArrows}
        onKeyDown={(e) => {
          if (e.target === rail.current && /^Arrow(Left|Right)$/.test(e.key)) {
            e.preventDefault();
            step(e.key === "ArrowRight" ? 1 : -1);
          }
        }}
      >
        {list.map((c, i) => (
          <li key={`${category}:${c.key}`} className="pop" style={{ "--i": i }}>
            <article className="card vid">
              <div className="pic relative overflow-hidden rounded-[26px]">
                <img
                  src={c.photo}
                  alt={`${c.category} creator${c.placeholder ? ", placeholder artwork" : ""}`}
                  loading="lazy"
                  width="720"
                  height="900"
                />
                <VideoPreview src={c.video} />
                {c.placeholder && (
                  <span className="tag absolute left-[12px] top-[12px] rounded-[99px]">
                    Placeholder
                  </span>
                )}
                <a
                  className="view absolute flex items-center justify-center left-[14px] right-[14px] bottom-[14px] min-h-[48px] gap-[8px] rounded-[99px]"
                  // href={c.profile}
                  aria-label={`View profile, ${c.category} creator`}
                >
                  View profile <Icon name="arrow-up-right" />
                </a>
              </div>
              <div className="meta flex justify-between items-start gap-[10px] mt-[20px]">
                <div>
                  <b>{c.name}</b>
                  {c.category}
                </div>
                <span className="plat">
                  <Icon name={platformIcon[c.platform] || "play"} />
                  {c.platform}
                </span>
              </div>
            </article>
          </li>
        ))}
        <li
          key={`join:${category}`}
          className="pop j"
          style={{ "--i": list.length }}
        >
          <div className="joincard flex flex-col justify-between items-start rounded-[26px] gap-[20px]">
            <Spark />
            <b>
              {category
                ? `Create ${category === "UGC" ? category : category.toLowerCase()} content? This spot could be yours.`
                : "Make content? This spot could be yours."}
            </b>
            <a
              className="btn sm inline-flex items-center justify-center whitespace-nowrap gap-[10px] min-h-[52px] rounded-[99px]"
              href={IGNITE.join}
            >
              Join as a creator <Icon name="arrow-up-right" />
            </a>
          </div>
        </li>
      </ul>
    
    </section>
  );
}
function PartnerLogos() {
  return (
    <ul id="logos">
      {IGNITE.partners.map((p) => (
        <li key={p.src}>
          <img
            className="logo-real block w-full object-contain"
            src={p.src}
            alt={p.name}
            loading="lazy"
          />
        </li>
      ))}
    </ul>
  );
}
function FilmItems() {
  return IGNITE.films.map((f, i) => (
    <li
      key={f.key}
      className="vid rv"
      style={{ "--i": i, "--r": i % 2 ? "3deg" : "-3deg" }}
    >
      <button
        type="button"
        className="film relative block w-full overflow-hidden rounded-[26px]"
        data-i={i}
        aria-label={`Play ${f.title}, placeholder film`}
      >
        <img src={f.poster} alt="" loading="lazy" />
        <VideoPreview src={f.video} />
        <span className="tag absolute left-[12px] top-[12px] rounded-[99px]">
          Placeholder
        </span>
        <span className="pbtn absolute grid place-items-center left-[14px] bottom-[14px] w-[50px] h-[50px]">
          <Icon name="play" />
        </span>
      </button>
      <p>{f.title}</p>
    </li>
  ));
}

function useLandingMotion() {
  useEffect(() => {
    const $ = (s, r = document) => r.querySelector(s),
      $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const root = document.documentElement;
    const rm = matchMedia("(prefers-reduced-motion: reduce)");
    const hoverable = matchMedia("(hover: hover)").matches;
    const calm = calmNow,
      stop = stopVideo;
    const controller = new AbortController(),
      observers = [],
      stopDemos = [];
    const listen = (target, type, callback, options = {}) =>
      target.addEventListener(type, callback, {
        ...options,
        signal: controller.signal,
      });
    const makeObserver = (callback, options) => {
      const o = new IntersectionObserver(callback, options);
      observers.push(o);
      return o;
    };
    root.classList.add("js");
    const dlg = $("#viewer"),
      dv = $("video", dlg);
    listen($("#films"), "click", (e) => {
      const b = e.target.closest(".film");
      if (!b) return;
      const f = IGNITE.films[b.dataset.i];
      dv.src = f.video;
      dv.poster = f.poster;
      $("#viewerT").textContent = f.title;
      dlg.showModal();
      dv.play().catch(() => {});
    });
    listen($(".round", dlg), "click", () => dlg.close());
    listen(dlg, "click", (e) => {
      if (e.target === dlg) dlg.close();
    });
    listen(dlg, "close", () => {
      dv.pause();
      dv.removeAttribute("src");
      dv.load();
    });

    const stopFilms = watchVideos($("#films"));
    /* hero clips play only while on screen */
    const heroV = $$(".vcard video");
    let heroOn = false;
    const heroPlay = () =>
      heroV.forEach((v) => {
        if (heroOn && !calm()) {
          if (!v.src) v.src = v.dataset.src;
          v.play().catch(() => {});
        } else v.pause();
      });
    makeObserver((e) => {
      heroOn = e[0].isIntersecting;
      heroPlay();
    }).observe($("#collage"));

    /* ---------- reveals ---------- */
    $$(".hero-copy,.hero-art,.people-head,.films-head,.cr-art").forEach((e) =>
      e.classList.add("see"),
    );
    $$(".stage,.joincard,.brands li,.cr-art,.oppo").forEach(
      (e) => e.classList.contains("stage") && e.classList.add("rv"),
    );
    $$(".step-row li").forEach((e, i) => {
      e.classList.add("rv");
      e.style.setProperty("--i", i * 1.6);
      e.style.setProperty("--r", (i - 1) * 2.5 + "deg");
    });
    $$(".cut").forEach((e, i) => {
      e.classList.add("see");
    });
    const seeIO = makeObserver(
      (es, o) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            o.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    $$(".see,.rv").forEach((e) => seeIO.observe(e));

    /* ---------- cursor-responsive collage ---------- */
    const col = $("#collage"),
      layers = $$(".lay", col);
    let tx = 0,
      ty = 0,
      x = 0,
      y = 0,
      raf = 0;
    const tick = () => {
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      col.style.setProperty("--mx", x.toFixed(4));
      col.style.setProperty("--my", y.toFixed(4));
      raf =
        Math.abs(tx - x) + Math.abs(ty - y) > 0.002
          ? requestAnimationFrame(tick)
          : 0;
    };
    if (hoverable) {
      listen($(".hero"), "pointermove", (e) => {
        if (calm()) return;
        const r = col.getBoundingClientRect();
        tx = Math.max(
          -1,
          Math.min(1, (e.clientX - r.left - r.width / 2) / r.width),
        );
        ty = Math.max(
          -1,
          Math.min(1, (e.clientY - r.top - r.height / 2) / r.height),
        );
        if (!raf) raf = requestAnimationFrame(tick);
      });
      listen($(".hero"), "pointerleave", () => {
        tx = ty = 0;
        if (!raf) raf = requestAnimationFrame(tick);
      });
    }

    /* ---------- the Ignite spark travels each dotted path as you scroll ---------- */
    const trails = $$(".trail").map((t) => ({
      t,
      p: $("path", t),
      u: $(".trail-spark", t),
    }));
    trails.forEach((o) => {
      o.len = o.p.getTotalLength();
    });
    let queued = 0;
    function moveSparks() {
      queued = 0;
      const vh = innerHeight;
      for (const o of trails) {
        const r = o.t.getBoundingClientRect();
        if (!r.height || r.bottom < -80 || r.top > vh + 80) continue;
        const k = calm()
          ? 0.5
          : Math.max(0, Math.min(1, (vh * 0.92 - r.top) / (vh * 0.62)));
        const q = o.p.getPointAtLength(o.len * k);
        o.u.setAttribute(
          "transform",
          `translate(${q.x - 22} ${q.y - 22}) rotate(${calm() ? 0 : k * 270} 22 22)`,
        );
      }
    }
    const queue = () => {
      if (!queued) queued = requestAnimationFrame(moveSparks);
    };
    listen(window, "scroll", queue, { passive: true });
    listen(window, "resize", queue);
    moveSparks();

    /* ---------- platform previews ---------- */
    const scripts = {
      discover: [
        ["type"],
        ["move", ".c-filter"],
        ["press", ".c-filter"],
        ["on", ".c-filter"],
        ["f", "f1"],
        ["wait", 700],
        ["move", ".short"],
        ["press", ".short"],
        ["f", "f2"],
        ["away", 74, 74],
      ],
      campaign: [
        ["type"],
        ["move", ".c-ugc"],
        ["press", ".c-ugc"],
        ["on", ".c-ugc"],
        ["f", "f1"],
        ["wait", 400],
        ["move", ".c-publish"],
        ["press", ".c-publish"],
        ["f", "f2"],
        ["text", ".c-publish", "Published"],
        ["text", ".state", "Live"],
        ["wait", 800],
        ["f", "f3"],
        ["away", 20, 76],
      ],
      chat: [
        ["wait", 500],
        ["move", ".c-accept"],
        ["press", ".c-accept"],
        ["f", "f1"],
        ["text", ".c-accept u", "Accepted"],
        ["wait", 500],
        ["f", "f2"],
        ["away", 62, 78],
        ["wait", 900],
        ["f", "f3"],
        ["wait", 700],
        ["f", "f4"],
      ],
    };
    $$(".stage").forEach((stage) => {
      const steps = scripts[stage.dataset.demo],
        typed = $(".typed", stage),
        cur = $(".cursor", stage),
        full = typed?.dataset.type;
      const orig = new Map();
      steps
        .filter((s) => s[0] === "text")
        .forEach((s) => orig.set(s[1], $(s[1], stage).textContent));
      let token = 0,
        visible = false;
      const pos = (px, py) => {
        cur.style.setProperty("--cx", px + "px");
        cur.style.setProperty("--cy", py + "px");
      };
      const reset = () => {
        stage.classList.remove("f1", "f2", "f3", "f4");
        $$(".on", stage).forEach((e) => e.classList.remove("on"));
        orig.forEach((t, s) => {
          $(s, stage).textContent = t;
        });
        if (typed) typed.textContent = "";
        pos(stage.clientWidth * 0.5, stage.clientHeight * 0.86);
      };
      const finish = () => {
        reset();
        if (typed) typed.textContent = full;
        steps.forEach((s) => apply(s));
      };
      const apply = (s) => {
        const el =
          s[1] && s[0] !== "f" && typeof s[1] === "string"
            ? $(s[1], stage)
            : null;
        if (s[0] === "on") el.classList.add("on");
        if (s[0] === "f") stage.classList.add(s[1]);
        if (s[0] === "text") el.textContent = s[2];
        if (s[0] === "move") {
          const a = stage.getBoundingClientRect(),
            b = el.getBoundingClientRect();
          pos(b.left - a.left + b.width * 0.6, b.top - a.top + b.height * 0.55);
        }
        if (s[0] === "away")
          pos(
            (stage.clientWidth * s[1]) / 100,
            (stage.clientHeight * s[2]) / 100,
          );
      };
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      async function loop() {
        const me = ++token,
          ok = () => me === token && visible && !calm();
        while (ok()) {
          reset();
          await wait(700);
          for (const s of steps) {
            if (!ok()) return;
            if (s[0] === "type") {
              for (let i = 1; i <= full.length; i++) {
                if (!ok()) return;
                typed.textContent = full.slice(0, i);
                await wait(42);
              }
              await wait(350);
            } else if (s[0] === "wait") await wait(s[1]);
            else if (s[0] === "press") {
              const e = $(s[1], stage);
              e.classList.add("press");
              cur.style.scale = ".84";
              await wait(160);
              e.classList.remove("press");
              cur.style.scale = "";
            } else {
              apply(s);
              if (s[0] === "move") await wait(950);
            }
          }
          await wait(3600);
        }
      }
      const go = () => {
        token++;
        if (calm()) finish();
        else if (visible) loop();
      };
      makeObserver(
        (e) => {
          visible = e[0].isIntersecting;
          if (visible) go();
          else token++;
        },
        { threshold: 0.35 },
      ).observe(stage);
      finish();
      listen(document, "calmchange", go);
      stopDemos.push(() => {
        token++;
        visible = false;
      });
    });

    /* ---------- header menu + pause control ---------- */
    const mb = $(".menu-btn"),
      nav = $("#nav");
    const menu = (o) => {
      nav.classList.toggle("open", o);
      mb.setAttribute("aria-expanded", o);
      mb.setAttribute("aria-label", o ? "Close menu" : "Open menu");
      $("use", mb).setAttribute("href", o ? "#i-x" : "#i-menu");
    };
    listen(mb, "click", () => menu(!nav.classList.contains("open")));
    listen(nav, "click", (e) => e.target.closest("a") && menu(false));
    listen(window, "keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        menu(false);
        mb.focus();
      }
    });
    const calmBtn = $("#calm");
    const announce = () => {
      document.dispatchEvent(new Event("calmchange"));
      heroPlay();
      $$(".live").forEach(stop);
      queue();
    };

    listen(rm, "change", announce);

    return () => {
      controller.abort();
      observers.forEach((o) => o.disconnect());
      stopDemos.forEach((stop) => stop());
      stopFilms();
      cancelAnimationFrame(raf);
      cancelAnimationFrame(queued);
      heroV.forEach((v) => v.pause());
      root.classList.remove("js", "calm");
    };
  }, []);
}
export function Landing() {
  useLandingMotion();
  return (
    <>
      <style id="ignite-landing-styles">{LANDING_STYLES}</style>

      <svg
        width={"0"}
        height={"0"}
        style={{ position: "absolute" }}
        aria-hidden={"true"}
      >
        <symbol id={"spark"} viewBox={"0 0 100 100"}>
          <path
            className={"sp-o"}
            d={
              "M50.0 3.0 L55.9 35.7 L69.1 30.9 L64.3 44.1 L97.0 50.0 L64.3 55.9 L69.1 69.1 L55.9 64.3 L50.0 97.0 L44.1 64.3 L30.9 69.1 L35.7 55.9 L3.0 50.0 L35.7 44.1 L30.9 30.9 L44.1 35.7Z"
            }
          />
          <path
            className={"sp-i"}
            d={
              "M50 31l4.5 14.5L69 50l-14.500 4.500L50 69l-4.500-14.500L31 50l14.500-4.500z"
            }
          />
        </symbol>
        <symbol id={"cursor"} viewBox={"0 0 28 32"}>
          <path
            d={"M4 2.500l20.500 13.200-9.400 2.100-4.600 9.200z"}
            fill={"#1F3FD0"}
            stroke={"#FFFCF3"}
            strokeWidth={"2.600"}
            strokeLinejoin={"round"}
          />
        </symbol>
        <symbol id={"i-arrow-up-right"} viewBox={"0 0 24 24"}>
          <path d={"M7 7h10v10"} /> <path d={"M7 17 17 7"} />
        </symbol>
        <symbol id={"i-users"} viewBox={"0 0 24 24"}>
          <path d={"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"} />{" "}
          <circle cx={"9"} cy={"7"} r={"4"} />{" "}
          <path d={"M22 21v-2a4 4 0 0 0-3-3.87"} />{" "}
          <path d={"M16 3.13a4 4 0 0 1 0 7.75"} />
        </symbol>
        <symbol id={"i-target"} viewBox={"0 0 24 24"}>
          <circle cx={"12"} cy={"12"} r={"10"} />{" "}
          <circle cx={"12"} cy={"12"} r={"6"} />{" "}
          <circle cx={"12"} cy={"12"} r={"2"} />
        </symbol>
        <symbol id={"i-handshake"} viewBox={"0 0 24 24"}>
          <path d={"m11 17 2 2a1 1 0 1 0 3-3"} />{" "}
          <path
            d={
              "m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"
            }
          />{" "}
          <path d={"m21 3 1 11h-2"} />{" "}
          <path d={"M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"} /> <path d={"M3 4h8"} />
        </symbol>
        <symbol id={"i-search"} viewBox={"0 0 24 24"}>
          <circle cx={"11"} cy={"11"} r={"8"} /> <path d={"m21 21-4.3-4.3"} />
        </symbol>
        <symbol id={"i-heart"} viewBox={"0 0 24 24"}>
          <path
            d={
              "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
            }
          />
        </symbol>
        <symbol id={"i-message-circle"} viewBox={"0 0 24 24"}>
          <path d={"M7.9 20A9 9 0 1 0 4 16.1L2 22Z"} />
        </symbol>
        <symbol id={"i-camera"} viewBox={"0 0 24 24"}>
          <path
            d={
              "M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"
            }
          />{" "}
          <circle cx={"12"} cy={"13"} r={"3"} />
        </symbol>
        <symbol id={"i-play"} viewBox={"0 0 24 24"}>
          <polygon points={"6 3 20 12 6 21 6 3"} />
        </symbol>
        <symbol id={"i-mail"} viewBox={"0 0 24 24"}>
          <rect width={"20"} height={"16"} x={"2"} y={"4"} rx={"2"} />{" "}
          <path d={"m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"} />
        </symbol>
        <symbol id={"i-map-pin"} viewBox={"0 0 24 24"}>
          <path
            d={
              "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"
            }
          />{" "}
          <circle cx={"12"} cy={"10"} r={"3"} />
        </symbol>
        <symbol id={"i-instagram"} viewBox={"0 0 24 24"}>
          <rect width={"20"} height={"20"} x={"2"} y={"2"} rx={"5"} ry={"5"} />{" "}
          <path d={"M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"} />{" "}
          <line x1={"17.5"} x2={"17.51"} y1={"6.5"} y2={"6.5"} />
        </symbol>
        <symbol id={"i-facebook"} viewBox={"0 0 24 24"}>
          <path
            d={
              "M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"
            }
          />
        </symbol>
        <symbol id={"i-linkedin"} viewBox={"0 0 24 24"}>
          <path
            d={
              "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"
            }
          />{" "}
          <rect width={"4"} height={"12"} x={"2"} y={"9"} />{" "}
          <circle cx={"4"} cy={"4"} r={"2"} />
        </symbol>
        <symbol id={"i-youtube"} viewBox={"0 0 24 24"}>
          <path
            d={
              "M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"
            }
          />{" "}
          <path d={"m10 15 5-3-5-3z"} />
        </symbol>
        <symbol id={"i-music-2"} viewBox={"0 0 24 24"}>
          <circle cx={"8"} cy={"18"} r={"4"} /> <path d={"M12 18V2l7 4"} />
        </symbol>
        <symbol id={"i-check"} viewBox={"0 0 24 24"}>
          <path d={"M20 6 9 17l-5-5"} />
        </symbol>
        <symbol id={"i-plus"} viewBox={"0 0 24 24"}>
          <path d={"M5 12h14"} /> <path d={"M12 5v14"} />
        </symbol>
        <symbol id={"i-chevron-left"} viewBox={"0 0 24 24"}>
          <path d={"m15 18-6-6 6-6"} />
        </symbol>
        <symbol id={"i-chevron-right"} viewBox={"0 0 24 24"}>
          <path d={"m9 18 6-6-6-6"} />
        </symbol>
        <symbol id={"i-menu"} viewBox={"0 0 24 24"}>
          <line x1={"4"} x2={"20"} y1={"12"} y2={"12"} />{" "}
          <line x1={"4"} x2={"20"} y1={"6"} y2={"6"} />{" "}
          <line x1={"4"} x2={"20"} y1={"18"} y2={"18"} />
        </symbol>
        <symbol id={"i-x"} viewBox={"0 0 24 24"}>
          <path d={"M18 6 6 18"} /> <path d={"m6 6 12 12"} />
        </symbol>
        <symbol id={"i-calendar"} viewBox={"0 0 24 24"}>
          <path d={"M8 2v4"} /> <path d={"M16 2v4"} />{" "}
          <rect width={"18"} height={"18"} x={"3"} y={"4"} rx={"2"} />{" "}
          <path d={"M3 10h18"} />
        </symbol>
        <symbol id={"i-send"} viewBox={"0 0 24 24"}>
          <path
            d={
              "M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"
            }
          />{" "}
          <path d={"m21.854 2.147-10.94 10.939"} />
        </symbol>
        <symbol id={"i-sliders-horizontal"} viewBox={"0 0 24 24"}>
          <line x1={"21"} x2={"14"} y1={"4"} y2={"4"} />{" "}
          <line x1={"10"} x2={"3"} y1={"4"} y2={"4"} />{" "}
          <line x1={"21"} x2={"12"} y1={"12"} y2={"12"} />{" "}
          <line x1={"8"} x2={"3"} y1={"12"} y2={"12"} />{" "}
          <line x1={"21"} x2={"16"} y1={"20"} y2={"20"} />{" "}
          <line x1={"12"} x2={"3"} y1={"20"} y2={"20"} />{" "}
          <line x1={"14"} x2={"14"} y1={"2"} y2={"6"} />{" "}
          <line x1={"8"} x2={"8"} y1={"10"} y2={"14"} />{" "}
          <line x1={"16"} x2={"16"} y1={"18"} y2={"22"} />
        </symbol>
        <symbol id={"i-bell"} viewBox={"0 0 24 24"}>
          <path d={"M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"} />{" "}
          <path d={"M10.3 21a1.94 1.94 0 0 0 3.4 0"} />
        </symbol>
      </svg>
      <a
        className={
          "skip absolute left-[12px] top-[-60px] z-[99] rounded-[12px]"
        }
        href={"#main"}
      >
        Skip to content
      </a>

      <header className={"site-head sticky top-[0] z-[40]"} id={"top"}>
        <div
          className={
            "wrap head-row w-full grid items-center h-[72px] gap-[20px]"
          }
        >
          <a
            className={"brand inline-flex items-center gap-[13px]"}
            href={"#top"}
            aria-label={"Ignite home"}
          >
            <img
              src={"/assets/ignite-mark.png"}
              alt={""}
              width={"33"}
              height={"44"}
            />
            <span>
              ignite<i>.</i>
            </span>
          </a>
          <nav className={"nav flex gap-[36px]"} id={"nav"} aria-label={"Main"}>
            <a href={"#features"}>Platform</a>
            <a href={"#how-it-works"}>How it works</a>
            <a href={"#creators"}>For creators</a>
            <a className={"nav-only hidden"} href={"/login"}>
              Sign in
            </a>
          </nav>
          <div className={"head-cta flex justify-end items-center gap-[12px]"}>
            {/* <a className={"btn ghost sm hide-s inline-flex items-center justify-center whitespace-nowrap gap-[10px] min-h-[52px] rounded-[99px]"} href={"/login"}>Sign in</a> */}
            <a
              className={
                "btn sm inline-flex items-center justify-center whitespace-nowrap gap-[10px] min-h-[52px] rounded-[99px]"
              }
              href={"/register"}
            >
              Get started{" "}
              <svg className={"ic flex-none"}>
                <use href={"#i-arrow-up-right"} />
              </svg>
            </a>
            <button
              className={"menu-btn hidden place-items-center w-[44px] h-[44px]"}
              type={"button"}
              aria-label={"Open menu"}
              aria-expanded={"false"}
              aria-controls={"nav"}
            >
              <svg className={"ic flex-none"}>
                <use href={"#i-menu"} />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <main id={"main"}>
        {/* HERO */}
        <section className={"hero"}>
          <div className={"wrap hero-grid w-full grid items-center"}>
            <div className={"hero-copy"}>
              <h1>
                <span>Good people.</span> <span>Great content.</span>{" "}
                <span className={"ul relative"}>
                  Real impact.
                  <svg
                    viewBox={"0 0 300 24"}
                    preserveAspectRatio={"none"}
                    aria-hidden={"true"}
                  >
                    <path
                      pathLength={"1"}
                      d={"M4 15C52 5 98 6 146 12s96 7 150-4"}
                    />
                  </svg>
                </span>
              </h1>
              <p className={"lede"}>
                The space where brands meet creators. Discover influencers, work
                with UGC talent and turn creative ideas into meaningful
                collaborations.
              </p>
              <div className={"btns flex flex-wrap gap-[16px] mt-[28px]"}>
                <a
                  className={
                    "btn inline-flex items-center justify-center whitespace-nowrap gap-[10px] min-h-[52px] rounded-[99px]"
                  }
                  href={"/register?role=company"}
                >
                  I'm a company{" "}
                  <svg className={"ic flex-none"}>
                    <use href={"#i-arrow-up-right"} />
                  </svg>
                </a>
                <a
                  className={
                    "btn ghost inline-flex items-center justify-center whitespace-nowrap gap-[10px] min-h-[52px] rounded-[99px]"
                  }
                  href={"/register?role=ugc_creator"}
                >
                  I'm a creator{" "}
                  <svg className={"ic flex-none"}>
                    <use href={"#i-arrow-up-right"} />
                  </svg>
                </a>
              </div>
              <div
                className={"community flex items-center gap-[16px] mt-[28px]"}
              >
                <div className={"faces flex"} aria-hidden={"true"}>
                  <img src={"/assets/avatar-beauty.webp"} alt={""} />
                  <img src={"/assets/avatar-comedy.webp"} alt={""} />
                  <img src={"/assets/avatar-travel.webp"} alt={""} />
                </div>
                <p>
                  <b>Built for the creative community</b>Brands, influencers
                  &amp; UGC creators
                </p>
              </div>
            </div>

            <div className={"hero-art w-full max-w-[640px]"}>
              <div
                className={"collage relative w-full"}
                id={"collage"}
                role={"img"}
                aria-label={
                  "Collage of creators at work: a selfie in an arch, two vertical video clips, a collaboration request and a creator profile. Placeholder artwork."
                }
              >
                <div className={"lay absolute"} style={{ "--d": "-10" }}>
                  <span className={"dots pink-dots a absolute"}></span>
                  <span className={"dots blue-dots b absolute"}></span>
                </div>
                <div className={"arch absolute overflow-hidden"}></div>
                <img
                  className={"figure lay absolute"}
                  style={{ "--d": "9" }}
                  src={"/assets/hero-creator.webp"}
                  alt={""}
                  width={"1000"}
                  height={"1080"}
                  fetchpriority={"high"}
                />
                <div
                  className={"lay vcard v1 absolute"}
                  style={{ "--d": "20" }}
                >
                  <div className={"float"} style={{ "--t": "7s" }}>
                    <video
                      muted
                      loop
                      playsInline
                      preload={"none"}
                      poster={"/assets/hero-food.webp"}
                      data-src={"/assets/hero-food.mp4"}
                    ></video>
                    <span className={"vplay absolute grid place-items-center"}>
                      <svg className={"ic flex-none"}>
                        <use href={"#i-play"} />
                      </svg>
                    </span>
                  </div>
                </div>
                <div
                  className={"lay vcard v2 absolute"}
                  style={{ "--d": "26" }}
                >
                  <div
                    className={"float"}
                    style={{ "--t": "8.5s", "--dl": "-3s" }}
                  >
                    <video
                      muted
                      loop
                      playsInline
                      preload={"none"}
                      poster={"/assets/hero-travel.webp"}
                      data-src={"/assets/hero-travel.mp4"}
                    ></video>
                    <span className={"vplay absolute grid place-items-center"}>
                      <svg className={"ic flex-none"}>
                        <use href={"#i-play"} />
                      </svg>
                    </span>
                  </div>
                </div>
                <div className={"lay note absolute"} style={{ "--d": "32" }}>
                  <div
                    className={"float note-in"}
                    style={{ "--t": "6.5s", "--dl": "-2s" }}
                  >
                    <span
                      className={"note-ic grid place-items-center flex-none"}
                    >
                      <svg className={"ic flex-none"}>
                        <use href={"#i-handshake"} />
                      </svg>
                    </span>
                    <span>
                      <b>New collaboration request</b>From a sample brand
                    </span>
                  </div>
                </div>
                <div className={"lay prof absolute"} style={{ "--d": "16" }}>
                  <div
                    className={"float prof-in"}
                    style={{ "--t": "9s", "--dl": "-5s" }}
                  >
                    <img src={"/assets/avatar-ugc.webp"} alt={""} />
                    <span>
                      <b>Creator name</b>UGC, Kathmandu
                    </span>
                    <svg className={"spark flex-none"}>
                      <use href={"#spark"} />
                    </svg>
                  </div>
                </div>
                <div className={"lay burst absolute"} style={{ "--d": "-18" }}>
                  <div
                    className={
                      "burst-in relative w-full h-full grid place-items-center"
                    }
                  >
                    <svg viewBox={"0 0 200 200"}>
                      <path
                        className={"burst-shape"}
                        d={
                          "M197 100 L179 114 L191 133 L169 140 L174 162 L151 161 L148 184 L127 175 L117 196 L100 180 L83 196 L73 175 L52 184 L49 161 L26 162 L31 140 L9 133 L21 114 L3 100 L21 86 L9 67 L31 60 L26 38 L49 39 L51 16 L73 25 L83 4 L100 20 L117 4 L127 25 L148 16 L151 39 L174 38 L169 60 L191 67 L179 86Z"
                        }
                      />
                    </svg>
                    <b>
                      Let's
                      <br />
                      collaborate!
                    </b>
                  </div>
                </div>
                <svg
                  className={"hand h1 absolute"}
                  viewBox={"0 0 120 90"}
                  aria-hidden={"true"}
                >
                  <path pathLength={"1"} d={"M8 12C20 62 58 78 104 62"} />
                  <path pathLength={"1"} d={"M84 48l22 13-16 20"} />
                </svg>
                <svg
                  className={"hand h2 absolute"}
                  viewBox={"0 0 90 100"}
                  aria-hidden={"true"}
                >
                  <path pathLength={"1"} d={"M76 92C84 48 58 18 14 20"} />
                  <path pathLength={"1"} d={"M32 4L13 20l17 18"} />
                </svg>
                <svg className={"spark s1 flex-none"}>
                  <use href={"#spark"} />
                </svg>
                <svg className={"spark s2 flex-none"}>
                  <use href={"#spark"} />
                </svg>
                <svg className={"spark s3 flex-none"}>
                  <use href={"#spark"} />
                </svg>
                <span className={"doodle d1 absolute grid place-items-center"}>
                  <svg className={"ic flex-none"}>
                    <use href={"#i-camera"} />
                  </svg>
                </span>
                <span className={"doodle d2 absolute grid place-items-center"}>
                  <svg className={"ic flex-none"}>
                    <use href={"#i-heart"} />
                  </svg>
                </span>
                <span className={"doodle d3 absolute grid place-items-center"}>
                  <svg className={"ic flex-none"}>
                    <use href={"#i-message-circle"} />
                  </svg>
                </span>
              </div>
              <p className={"ph-note"}>
                Placeholder artwork, ready to swap for approved creator
                photography.
              </p>
            </div>
          </div>
        </section>

        {/* MARQUEE */}
        <div
          className={"marquee relative overflow-hidden z-[3] mb-[-26px]"}
          role={"img"}
          aria-label={"Create, connect, collaborate, inspire, grow"}
        >
          <MarqueeContent />
        </div>

        {/* STRIP (existing) */}
        <section className={"strip"} aria-label={"What Ignite gives you"}>
          <div className={"wrap strip-row w-full grid"}>
            <div>
              <h3>Creator discovery</h3>
              <p>Find talent that fits your brand.</p>
            </div>
            <div>
              <h3>Campaign workspace</h3>
              <p>Manage collaborations in one place.</p>
            </div>
            <div>
              <h3>Better connections</h3>
              <p>Build relationships that last.</p>
            </div>
          </div>
        </section>

        {/* FEATURED CREATORS */}
        <CreatorGallery />

        {/* BRANDS */}
        <section className={"brands"} aria-labelledby={"brandsH"}>
          <div className={"wrap brands-row w-full grid items-center"}>
            <h2 id={"brandsH"}>Good company to&nbsp;be&nbsp;in.</h2>
            <PartnerLogos />
          </div>
        </section>

        {/* PLATFORM */}
        <section className={"sec features"} id={"features"}>
          <div className={"wrap w-full"}>
            <div className={"intro max-w-[820px]"}>
              <p
                className={
                  "pill yellow inline-flex items-center gap-[10px] rounded-[99px]"
                }
              >
                What you can do
              </p>
              <h2>Everything starts with a connection.</h2>
              <p className={"lede"}>
                From finding the right talent to managing the final
                collaboration, keep your creative workflow organised.
              </p>
            </div>

            <article className={"feat grid items-center"}>
              <div className={"feat-copy"}>
                <p
                  className={
                    "pill inline-flex items-center gap-[10px] rounded-[99px]"
                  }
                >
                  Creator discovery
                </p>
                <h3>Find the right creators for your brand.</h3>
                <p>
                  Explore influencers and UGC creators across social platforms.
                  Find people whose audience, content and style align with your
                  brand.
                </p>
                <a
                  className={
                    "link inline-flex items-center gap-[9px] min-h-[44px]"
                  }
                  href={"#how-it-works"}
                >
                  Explore the platform{" "}
                  <svg className={"ic flex-none"}>
                    <use href={"#i-arrow-up-right"} />
                  </svg>
                </a>
              </div>
              <div
                className={"stage pinkish relative"}
                data-demo={"discover"}
                role={"img"}
                aria-label={
                  "Preview of creator discovery: searching, filtering by category and shortlisting a creator. Sample data."
                }
              >
                <div
                  className={
                    "stage-arch absolute overflow-hidden top-[0] bottom-[0]"
                  }
                ></div>
                <div className={"win w-disc absolute"}>
                  <div className={"win-bar flex items-center rounded-[99px]"}>
                    <svg className={"ic flex-none"}>
                      <use href={"#i-search"} />
                    </svg>
                    <span
                      className={"typed whitespace-nowrap overflow-hidden"}
                      data-type={"Travel creators in Kathmandu"}
                    ></span>
                    <i className={"caret w-[2px]"}></i>
                  </div>
                  <div className={"chips flex flex-wrap"}>
                    <span className={"chip c-filter rounded-[99px]"}>
                      Travel
                    </span>
                    <span className={"chip rounded-[99px]"}>Instagram</span>
                    <span className={"chip rounded-[99px]"}>Reels</span>
                    <span className={"chip icon rounded-[99px]"}>
                      <svg className={"ic flex-none"}>
                        <use href={"#i-sliders-horizontal"} />
                      </svg>
                    </span>
                  </div>
                  <div className={"people-grid grid"}>
                    <div className={"pcard dimmable relative"}>
                      <img src={"/assets/avatar-food.webp"} alt={""} />
                      <b>Food creator</b>
                      <span>Instagram</span>
                    </div>
                    <div className={"pcard hit relative"}>
                      <img src={"/assets/avatar-travel.webp"} alt={""} />
                      <b>Travel creator</b>
                      <span>YouTube</span>
                      <em className={"short absolute grid place-items-center"}>
                        <svg className={"ic flex-none"}>
                          <use href={"#i-heart"} />
                        </svg>
                      </em>
                    </div>
                    <div className={"pcard dimmable relative"}>
                      <img src={"/assets/avatar-beauty.webp"} alt={""} />
                      <b>Beauty creator</b>
                      <span>TikTok</span>
                    </div>
                  </div>
                </div>
                <div className={"over o-short absolute"}>
                  <img src={"/assets/avatar-travel.webp"} alt={""} />
                  <span>
                    <b>Added to shortlist</b>Travel creator
                  </span>
                  <i className={"tick grid place-items-center"}>
                    <svg className={"ic flex-none"}>
                      <use href={"#i-check"} />
                    </svg>
                  </i>
                </div>
                <svg className={"cursor absolute left-[0] top-[0] z-[5]"}>
                  <use href={"#cursor"} />
                </svg>
              </div>
            </article>

            <svg
              className={"trail w-full"}
              viewBox={"0 0 1200 150"}
              aria-hidden={"true"}
            >
              <path d={"M905 8C905 92 760 74 600 74S295 60 295 142"} />
              <use
                href={"#spark"}
                className={"trail-spark"}
                width={"44"}
                height={"44"}
              />
            </svg>

            <article className={"feat flip grid items-center"}>
              <div className={"feat-copy"}>
                <p
                  className={
                    "pill inline-flex items-center gap-[10px] rounded-[99px]"
                  }
                >
                  Campaign management
                </p>
                <h3>Turn creative ideas into campaigns.</h3>
                <p>
                  Create campaigns, receive applications, shortlist creators and
                  manage collaborations without losing track of the details.
                </p>
                <a
                  className={
                    "link inline-flex items-center gap-[9px] min-h-[44px]"
                  }
                  href={"#how-it-works"}
                >
                  Explore the platform{" "}
                  <svg className={"ic flex-none"}>
                    <use href={"#i-arrow-up-right"} />
                  </svg>
                </a>
              </div>
              <div
                className={"stage yellowish relative"}
                data-demo={"campaign"}
                role={"img"}
                aria-label={
                  "Preview of campaign creation: naming a campaign, choosing creator type and publishing it, then applications arriving. Sample data."
                }
              >
                <div
                  className={
                    "stage-arch absolute overflow-hidden top-[0] bottom-[0]"
                  }
                ></div>
                <div className={"win w-camp absolute"}>
                  <div className={"win-title flex items-center"}>
                    <b>New campaign</b>
                    <span className={"state whitespace-nowrap rounded-[99px]"}>
                      Draft
                    </span>
                  </div>
                  <p className={"fl"}>Campaign name</p>
                  <div className={"field flex items-center"}>
                    <span
                      className={"typed whitespace-nowrap overflow-hidden"}
                      data-type={"Festive season launch"}
                    ></span>
                    <i className={"caret w-[2px]"}></i>
                  </div>
                  <p className={"fl"}>Who are you looking for?</p>
                  <div className={"chips flex flex-wrap"}>
                    <span className={"chip rounded-[99px]"}>Influencer</span>
                    <span className={"chip c-ugc rounded-[99px]"}>
                      UGC creator
                    </span>
                  </div>
                  <p className={"fl"}>Deliverables</p>
                  <div className={"deliv flex"}>
                    <span>
                      <svg className={"ic flex-none"}>
                        <use href={"#i-play"} />
                      </svg>
                      Reel
                    </span>
                    <span>
                      <svg className={"ic flex-none"}>
                        <use href={"#i-camera"} />
                      </svg>
                      Photo set
                    </span>
                    <span className={"addd"}>
                      <svg className={"ic flex-none"}>
                        <use href={"#i-plus"} />
                      </svg>
                    </span>
                  </div>
                  <div
                    className={
                      "mini-btn c-publish inline-flex justify-center items-center rounded-[99px] flex"
                    }
                  >
                    Publish campaign
                  </div>
                </div>
                <div
                  className={
                    "over o-apps absolute flex-col items-start bottom-[0]"
                  }
                >
                  <b>New applications</b>
                  <div className={"stack flex"}>
                    <img src={"/assets/avatar-lifestyle.webp"} alt={""} />
                    <img src={"/assets/avatar-tech.webp"} alt={""} />
                    <img src={"/assets/avatar-fashion.webp"} alt={""} />
                  </div>
                  <span className={"mini-link"}>Review</span>
                </div>
                <svg className={"cursor absolute left-[0] top-[0] z-[5]"}>
                  <use href={"#cursor"} />
                </svg>
              </div>
            </article>

            <svg
              className={"trail w-full"}
              viewBox={"0 0 1200 150"}
              aria-hidden={"true"}
            >
              <path d={"M295 8C295 92 440 74 600 74S905 60 905 142"} />
              <use
                href={"#spark"}
                className={"trail-spark"}
                width={"44"}
                height={"44"}
              />
            </svg>

            <article className={"feat grid items-center"}>
              <div className={"feat-copy"}>
                <p
                  className={
                    "pill inline-flex items-center gap-[10px] rounded-[99px]"
                  }
                >
                  Communication
                </p>
                <h3>Keep every conversation moving.</h3>
                <p>
                  Stay connected with brands and creators. Keep discussions,
                  updates and collaboration details together in one workspace.
                </p>
                <a
                  className={
                    "link inline-flex items-center gap-[9px] min-h-[44px]"
                  }
                  href={"#how-it-works"}
                >
                  Explore the platform{" "}
                  <svg className={"ic flex-none"}>
                    <use href={"#i-arrow-up-right"} />
                  </svg>
                </a>
              </div>
              <div
                className={"stage bluish relative"}
                data-demo={"chat"}
                role={"img"}
                aria-label={
                  "Preview of messaging: a creator accepts a collaboration request and the conversation continues in chat. Sample data."
                }
              >
                <div
                  className={
                    "stage-arch absolute overflow-hidden top-[0] bottom-[0]"
                  }
                ></div>
                <div className={"win w-chat absolute"}>
                  <div className={"win-title flex items-center"}>
                    <img src={"/assets/avatar-beauty.webp"} alt={""} />
                    <b>Beauty creator</b>
                    <span className={"state whitespace-nowrap rounded-[99px]"}>
                      Festive season launch
                    </span>
                  </div>
                  <div className={"msgs flex flex-col"}>
                    <p className={"m me"}>
                      Hi! We loved your last video. Would you like to join our
                      campaign?
                    </p>
                    <p className={"m them m2"}>
                      Yes, I'm in. Can you share the brief?
                    </p>
                    <p className={"m me m3"}>Sending it here now.</p>
                    <p className={"m them typing flex"}>
                      <i></i>
                      <i></i>
                      <i></i>
                    </p>
                  </div>
                  <div
                    className={
                      "win-bar bottom flex items-center rounded-[99px] justify-between"
                    }
                  >
                    <span className={"ghosted"}>Write a message</span>
                    <svg className={"ic flex-none"}>
                      <use href={"#i-send"} />
                    </svg>
                  </div>
                </div>
                <div className={"over o-req absolute items-start left-[0]"}>
                  <span className={"note-ic grid place-items-center flex-none"}>
                    <svg className={"ic flex-none"}>
                      <use href={"#i-handshake"} />
                    </svg>
                  </span>
                  <div>
                    <b>Collaboration request</b>
                    <span>Sample brand, Festive season launch</span>
                    <div className={"req-btns flex"}>
                      <span
                        className={
                          "mini-btn c-accept inline-flex justify-center items-center rounded-[99px]"
                        }
                      >
                        <u>Accept</u>
                      </span>
                      <span
                        className={
                          "mini-btn plain inline-flex justify-center items-center rounded-[99px]"
                        }
                      >
                        Decline
                      </span>
                    </div>
                  </div>
                </div>
                <svg className={"cursor absolute left-[0] top-[0] z-[5]"}>
                  <use href={"#cursor"} />
                </svg>
              </div>
            </article>
           
          </div>
        </section>

        {/* CAMPAIGN GALLERY */}
        <section className={"sec films"} id={"campaigns"}>
          <div className={"wrap films-head w-full"}>
            <h2>
              Made by creators.{" "}
              <span className={"ul relative"}>
                Loved
                <svg
                  viewBox={"0 0 300 24"}
                  preserveAspectRatio={"none"}
                  aria-hidden={"true"}
                >
                  <path
                    pathLength={"1"}
                    d={"M4 15C52 5 98 6 146 12s96 7 150-4"}
                  />
                </svg>
              </span>{" "}
              by audiences.
            </h2>
          </div>
          <ul className={"film-row grid"} id={"films"}>
            <FilmItems />
          </ul>
          <p className={"wrap ph-note w-full"}>
            Placeholder films. Approved campaign videos drop into the same
            frames.
          </p>
        </section>

        {/* FOR CREATORS */}
        <section className={"stagepink"} id={"creators"}>
          <div className={"wrap cr-grid w-full grid items-center"}>
            <div>
              <p
                className={
                  "pill yellow inline-flex items-center gap-[10px] rounded-[99px]"
                }
              >
                For the creators
              </p>
              <h2>Your creativity deserves a bigger stage.</h2>
              <p className={"lede"}>
                Showcase your work, connect with brands, discover opportunities
                and turn your creative passion into professional collaborations.
              </p>
              <ul className={"ticks grid gap-[12px] max-w-[430px]"}>
                <li>
                  <svg className={"spark flex-none"}>
                    <use href={"#spark"} />
                  </svg>
                  Build your creator profile
                </li>
                <li>
                  <svg className={"spark flex-none"}>
                    <use href={"#spark"} />
                  </svg>
                  Discover brand campaigns
                </li>
                <li>
                  <svg className={"spark flex-none"}>
                    <use href={"#spark"} />
                  </svg>
                  Apply for collaboration opportunities
                </li>
                <li>
                  <svg className={"spark flex-none"}>
                    <use href={"#spark"} />
                  </svg>
                  Connect directly with companies
                </li>
              </ul>
              <a
                className={
                  "btn yel inline-flex items-center justify-center whitespace-nowrap gap-[10px] min-h-[52px] rounded-[99px]"
                }
                href={"/register?role=ugc_creator"}
              >
                Join as a creator{" "}
                <svg className={"ic flex-none"}>
                  <use href={"#i-arrow-up-right"} />
                </svg>
              </a>
            </div>
            <div
              className={"cr-art relative w-full max-w-[520px]"}
              role={"img"}
              aria-label={"A comedy creator on the mic. Placeholder artwork."}
            >
              <div className={"arch absolute overflow-hidden"}></div>
              <img src={"/assets/cut-comedy.webp"} alt={""} loading={"lazy"} />
              <div className={"oppo absolute rounded-[20px] max-w-[210px]"}>
                <span>Your next opportunity</span>
                <b>Starts with a connection.</b>
              </div>
              <svg
                className={"hand h3 absolute"}
                viewBox={"0 0 120 90"}
                aria-hidden={"true"}
              >
                <path pathLength={"1"} d={"M112 12C100 62 62 78 16 62"} />
                <path pathLength={"1"} d={"M36 48L14 61l16 20"} />
              </svg>
            </div>
          </div>
        </section>

        {/* STEPS */}
        <section className={"sec steps"} id={"how-it-works"}>
          <div className={"wrap w-full"}>
            <div className={"intro mid max-w-[820px]"}>
            
              <h2>Three steps. Better collaborations.</h2>
              <p className={"lede"}>
                No complicated process. Just the right people coming together.
              </p>
            </div>
            <div className={"steps-wrap mt-[56px]"}>
              <svg
                className={"trail step-trail w-full mb-[-26px]"}
                viewBox={"0 0 1200 120"}
                aria-hidden={"true"}
              >
                <path d={"M56 108C120 6 380 6 464 108C530 6 790 6 873 108"} />
                <use
                  href={"#spark"}
                  className={"trail-spark"}
                  width={"44"}
                  height={"44"}
                />
              </svg>
              <ol className={"step-row grid gap-[28px]"}>
                <li className={"y"}>
                  <span
                    className={
                      "num absolute grid place-items-center left-[24px] top-[-32px] w-[62px] h-[62px]"
                    }
                  >
                    1
                  </span>
                  <svg className={"ic flex-none"}>
                    <use href={"#i-users"} />
                  </svg>
                  <h3>Create your profile</h3>
                  <p>
                    Join as a company or creator and build your professional
                    profile.
                  </p>
                </li>
                <li>
                  <span
                    className={
                      "num absolute grid place-items-center left-[24px] top-[-32px] w-[62px] h-[62px]"
                    }
                  >
                    2
                  </span>
                  <svg className={"ic flex-none"}>
                    <use href={"#i-target"} />
                  </svg>
                  <h3>Find your match</h3>
                  <p>
                    Discover creators or explore campaigns that interest you.
                  </p>
                </li>
                <li className={"p"}>
                  <span
                    className={
                      "num absolute grid place-items-center left-[24px] top-[-32px] w-[62px] h-[62px]"
                    }
                  >
                    3
                  </span>
                  <svg className={"ic flex-none"}>
                    <use href={"#i-handshake"} />
                  </svg>
                  <h3>Start collaborating</h3>
                  <p>Connect, communicate and bring creative ideas to life.</p>
                </li>
              </ol>
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className={"finale relative"} id={"join"}>
          <div className={"wrap fin-in w-full relative text-center"}>
            <figure className={"cut k1 absolute left-[0] top-[0]"}>
              <img src={"/assets/cut-fashion.webp"} alt={""} loading={"lazy"} />
            </figure>
            <figure className={"cut k2 absolute right-[0]"}>
              <img src={"/assets/cut-travel.webp"} alt={""} loading={"lazy"} />
            </figure>
            <figure className={"cut k3 absolute bottom-[0]"}>
              <img src={"/assets/cut-beauty.webp"} alt={""} loading={"lazy"} />
            </figure>
            <svg className={"spark f1 flex-none"}>
              <use href={"#spark"} />
            </svg>
            <svg className={"spark f2 flex-none"}>
              <use href={"#spark"} />
            </svg>
            <svg className={"spark f3 flex-none"}>
              <use href={"#spark"} />
            </svg>
          
            <h2>
              <span>Let's make</span> <span>something</span>{" "}
              <span>happen.</span>
            </h2>
            <p className={"lede"}>
              Great collaborations don't happen by accident. Find your people,
              share your ideas and make something worth talking about.
            </p>
            <div className={"btns flex flex-wrap gap-[16px] mt-[28px]"}>
              <a
                className={
                  "btn lg inline-flex items-center justify-center whitespace-nowrap gap-[10px] min-h-[52px] rounded-[99px]"
                }
                href={"/register?role=company"}
              >
                I'm a Brand{" "}
                <svg className={"ic flex-none"}>
                  <use href={"#i-arrow-up-right"} />
                </svg>
              </a>
              <a
                className={
                  "btn lg ghost inline-flex items-center justify-center whitespace-nowrap gap-[10px] min-h-[52px] rounded-[99px]"
                }
                href={"/register?role=ugc_creator"}
              >
                I'm a Creator{" "}
                <svg className={"ic flex-none"}>
                  <use href={"#i-arrow-up-right"} />
                </svg>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className={"foot"}>
        <div className={"wrap w-full"}>
          <div className={"foot-grid grid gap-[40px]"}>
            <div>
              <a
                className={
                  "brand boxed inline-flex items-center gap-[13px] rounded-[16px] mb-[22px]"
                }
                href={"#top"}
                aria-label={"Ignite home"}
              >
                <img
                  src={"/assets/ignite-mark.png"}
                  alt={""}
                  width={"33"}
                  height={"44"}
                />
                <span>
                  ignite<i>.</i>
                </span>
              </a>
              <p>
                Bringing brands and creators closer. Discover talent, build
                meaningful partnerships and make creative ideas happen with
                Ignite.
              </p>
              <div className={"soc flex gap-[10px] mt-[22px]"}>
                <a href={"https://instagram.com"} aria-label={"Instagram"}>
                  <svg className={"ic flex-none"}>
                    <use href={"#i-instagram"} />
                  </svg>
                </a>
                <a href={"https://facebook.com"} aria-label={"Facebook"}>
                  <svg className={"ic flex-none"}>
                    <use href={"#i-facebook"} />
                  </svg>
                </a>
                <a href={"https://linkedin.com"} aria-label={"LinkedIn"}>
                  <svg className={"ic flex-none"}>
                    <use href={"#i-linkedin"} />
                  </svg>
                </a>
                <a href={"https://youtube.com"} aria-label={"YouTube"}>
                  <svg className={"ic flex-none"}>
                    <use href={"#i-youtube"} />
                  </svg>
                </a>
              </div>
            </div>
            <nav aria-label={"Platform"}>
              <h4>Legal</h4>
                 <a href={"/privacy-terms"}>Privacy &amp; Terms</a>
            </nav>
            <nav aria-label={"Community"}>
              <h4>Community</h4>
              <a href={"#creators"}>For creators</a>
              <a href={"/register?role=company"}>For companies</a>
              <a href={"/register?role=ugc_creator"}>Join as creator</a>
              <a href={"/login"}>Member login</a>
            </nav>
            <div className={"touch"}>
              <h4>Get in touch</h4>
              <a href={"mailto:info@adsdigital.com.np"}>
                <svg className={"ic flex-none"}>
                  <use href={"#i-mail"} />
                </svg>
                Contact our team
              </a>
              <p>
                <svg className={"ic flex-none"}>
                  <use href={"#i-map-pin"} />
                </svg>
                <a href="https://maps.app.goo.gl/6TGTwJi7fwsLnDeJ9">Triveni Square, Kathmandu Nepal</a>
              </p>
            </div>
          </div>
          <div
            className={
              "foot-cta flex items-center justify-between gap-[24px] rounded-[28px] mt-[56px]"
            }
          >
            <div>
              <h4>Have something creative in mind?</h4>
              <p>Find the people who can bring your next idea to life.</p>
            </div>
            <a
              className={
                "btn yel inline-flex items-center justify-center whitespace-nowrap gap-[10px] min-h-[52px] rounded-[99px]"
              }
              href={"/register"}
            >
              Join Ignite{" "}
              <svg className={"ic flex-none"}>
                <use href={"#i-arrow-up-right"} />
              </svg>
            </a>
          </div>
        </div>
       
        <div className={"foot-end mt-5 relative"}>
          <div className={"wrap w-full"}>
            <p>&copy; 2026 Ignite. All rights reserved.</p>

            <p>
              Powered by Ads Digital Pvt. Ltd. &middot; Made in Nepal
              &#127475;&#127477;
            </p>
          </div>
        </div>
      </footer>

      <dialog id={"viewer"} aria-labelledby={"viewerT"}>
        <button
          type={"button"}
          className={"round grid place-items-center w-[52px] h-[52px]"}
          aria-label={"Close"}
        >
          <svg className={"ic flex-none"}>
            <use href={"#i-x"} />
          </svg>
        </button>
        <video playsInline loop muted controls></video>
        <p id={"viewerT"}></p>
      </dialog>
    </>
  );
}

export default Landing;
