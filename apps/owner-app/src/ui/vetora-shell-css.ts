/** Current shell/portal layout. Legacy page styling remains in its existing source. */
export const vetoraShellCSS = `
#vetora-shell [role="heading"][tabindex="-1"]{outline:none}
#vetora-shell [role="button"]:focus-visible,#vetora-shell [role="checkbox"]:focus-visible,#vetora-shell [role="radio"]:focus-visible{outline:3px solid var(--brand-cyan);outline-offset:3px}
#vetora-shell.shell-contained{overflow:hidden}
#vetora-shell.shell-contained>.layout{height:100dvh;min-height:0}
#vetora-shell.shell-contained>.layout>.main{height:100%;min-height:0;display:flex;flex-direction:column}
#vetora-shell.shell-contained .topbar{flex:none}
#vetora-shell.shell-contained .shell-content{display:flex;flex-direction:column;flex:1;min-height:0;overflow:hidden}
#vetora-shell .topbar{gap:16px;flex-wrap:wrap;height:auto;min-height:76px}
#vetora-shell .top-actions{margin-left:auto}
#vetora-shell .topbar .login-btn:disabled,#vetora-shell .side-login:disabled{opacity:.6;cursor:default}
#vetora-shell .header-brand{display:flex;align-items:center;gap:8px;background:none;border:0;padding:0;color:var(--ink);cursor:pointer;flex-shrink:0;min-height:44px;min-width:44px}
#vetora-shell .header-brand .logo-paw{width:42px;height:42px}
#vetora-shell .header-brand .logo-paw img{width:100%;height:100%;object-fit:contain}
#vetora-shell .header-brand .brand-name{display:inline;font-size:25px;font-weight:850}
#vetora-shell .header-context{display:none;color:#52657d;font-size:14px;font-weight:600}
#vetora-shell .portal-nav{display:flex;gap:8px;align-items:center}
#vetora-shell .portal-nav .nav-link{min-height:44px;padding:8px 14px;width:auto}
#vetora-shell .mobile-bottom{overflow-x:auto}
#vetora-shell .mobile-bottom .nav-link{flex-shrink:0;min-width:64px}
#vetora-shell.portal-shell .content{max-width:1240px;margin:0 auto;padding-bottom:32px}
#vetora-shell.portal-shell .shell-content{padding-bottom:0}

#vetora-shell.portal-shell .hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(190px,28%);grid-template-areas:"copy art" "search art";height:auto;min-height:240px;align-items:center;gap:18px 28px;padding:28px 32px;overflow:hidden;background:#f2f7fb}
#vetora-shell.portal-shell .hero-copy{grid-area:copy;width:auto;max-width:none;min-width:0;z-index:1;display:block;padding:0}
#vetora-shell.portal-shell .hero h1{font-size:clamp(30px,3vw,40px);line-height:1.12;margin:0 0 12px;max-width:620px;letter-spacing:-1px}
#vetora-shell.portal-shell .hero p{font-size:16px;line-height:1.5;max-width:540px;margin:0}
#vetora-shell.portal-shell .hero-art{grid-area:art;position:static;inset:auto;width:100%;height:210px;object-fit:contain;object-position:center;opacity:1;mask-image:none;mix-blend-mode:normal}
#vetora-shell.portal-shell .search-panel{grid-area:search;margin:0;min-width:0}
#vetora-shell.portal-shell .search-row{display:flex;flex-wrap:nowrap;min-height:56px;padding:6px;gap:8px}
#vetora-shell.portal-shell .search-field{flex:1;min-width:0;padding-left:12px}
#vetora-shell.portal-shell .search-field input{min-width:0;width:100%;font-size:16px}
#vetora-shell.portal-shell .search-row>.primary{width:auto;min-width:92px;min-height:44px;padding:0 18px}

#vetora-shell.portal-shell .home-services{margin:28px 0}
#vetora-shell.portal-shell .home-services .section-head{margin-bottom:14px}
#vetora-shell.portal-shell .home-services .section-head p{font-size:14px;line-height:21px;max-width:660px}
#vetora-shell.portal-shell .categories{grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:0}
#vetora-shell.portal-shell .category{position:relative;min-width:0;min-height:204px;padding:20px;gap:10px;align-items:flex-start;justify-content:flex-start;white-space:normal;line-height:1.3;text-align:left;border:1px solid #d8e7ef;border-radius:20px;background:#eff8fc;overflow:hidden}
#vetora-shell.portal-shell .category[data-category="vaccination"]{background:#eef8f5}
#vetora-shell.portal-shell .category[data-category="diagnostic"]{background:#f0f3ff}
#vetora-shell.portal-shell .category[data-category="dental"]{background:#f6f1fb}
#vetora-shell.portal-shell .category[data-category="surgery"]{background:#eef5fb}
#vetora-shell.portal-shell .category[data-category="all"]{background:#f2f6fa}
#vetora-shell.portal-shell .category:hover{transform:translateY(-2px);border-color:#a9cbdc}
#vetora-shell.portal-shell .cat-art{position:absolute;right:16px;bottom:14px;display:block;width:88px;height:88px;overflow:visible;pointer-events:none;--category-symbol-size:64px}
#vetora-shell.portal-shell .cat-art img{position:absolute;left:50%;top:50%;display:block;max-width:none;max-height:none;object-fit:fill;mix-blend-mode:normal}
#vetora-shell.portal-shell .category-label{display:block;min-height:0;width:100%;text-align:left;font-size:17px;font-weight:700;line-height:22px}
#vetora-shell.portal-shell .category-description{display:block;max-width:calc(100% - 100px);font-size:13px;line-height:20px;font-weight:400;color:#52657d}
#vetora-shell.portal-shell .category-action{display:flex;align-items:center;gap:8px;margin-top:auto;padding-top:8px;min-height:32px;font-size:13px;line-height:20px;color:#154978;font-weight:700}
#vetora-shell .clinic-card .more,#vetora-shell .filters .filter{min-height:44px;display:inline-flex;align-items:center;justify-content:center;padding:0 12px}
#vetora-shell.portal-shell .cards{grid-template-columns:repeat(3,minmax(0,1fr))}
#vetora-shell .clinic-photo{height:auto;aspect-ratio:16/9}
#vetora-shell .clinic-photo img{height:100%;width:100%}
#vetora-shell .photo-credit{display:block;min-height:28px;padding:6px 15px;font-size:11px;line-height:16px;color:#52657d}
#vetora-shell .cards-preview .clinic-photo{height:150px;aspect-ratio:auto}
#vetora-shell .cards-preview .clinic-extra{display:none}

@media(min-width:951px){#vetora-shell .header-brand{display:none}#vetora-shell .header-context{display:block}}
@media(min-width:681px) and (max-width:950px){#vetora-shell .sidebar>.logo{visibility:hidden}}
@media(max-width:900px){#vetora-shell.portal-shell .cards{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(min-width:681px) and (max-width:1199px){#vetora-shell.portal-shell .categories{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:680px){
 #vetora-shell .topbar{padding:10px 14px;gap:8px;min-height:68px}
 #vetora-shell .header-brand .brand-name{font-size:21px}
 #vetora-shell .header-brand .logo-paw{width:32px;height:32px}
 #vetora-shell .portal-nav{order:3;width:100%;justify-content:center}
 #vetora-shell .portal-nav .nav-link{justify-content:center;flex:1}
 #vetora-shell .login-btn{padding:0 12px;font-size:12px;min-height:44px}
 #vetora-shell.portal-shell .content{padding-bottom:90px}
 #vetora-shell.portal-shell .hero{grid-template-columns:minmax(0,1fr) 108px;grid-template-areas:"copy art" "search search";min-height:0;gap:16px 10px;padding:20px 16px}
 #vetora-shell.portal-shell .hero h1{font-size:27px;max-width:none;letter-spacing:-.6px;margin-bottom:8px}
 #vetora-shell.portal-shell .hero p{font-size:13px;line-height:1.45;max-width:none}
 #vetora-shell.portal-shell .hero-art{height:142px}
 #vetora-shell.portal-shell .search-row{min-height:56px;gap:4px}
 #vetora-shell.portal-shell .search-field{padding-left:6px;gap:6px}
 #vetora-shell.portal-shell .search-row>.primary{min-width:76px;padding:0 12px}
 #vetora-shell.portal-shell .home-services{margin:24px 0}
 #vetora-shell.portal-shell .home-services .section-head p{font-size:13px;line-height:20px}
 #vetora-shell.portal-shell .categories{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:0;padding:0;overflow:visible}
 #vetora-shell.portal-shell .category{min-height:216px;padding:16px 12px;gap:8px;border-radius:16px}
 #vetora-shell.portal-shell .cat-art{right:8px;bottom:10px;width:64px;height:64px;--category-symbol-size:46px}
 #vetora-shell.portal-shell .category-label{font-size:15px;line-height:20px}
 #vetora-shell.portal-shell .category-description{max-width:none;font-size:12px;line-height:18px}
 #vetora-shell.portal-shell .category-action{font-size:12px;padding-top:18px}
 #vetora-shell.portal-shell .cards{grid-template-columns:minmax(0,1fr)}
}
@media(max-width:360px){
 #vetora-shell.portal-shell .hero{grid-template-columns:minmax(0,1fr) 100px;grid-template-areas:"headline headline" "description art" "search search";gap:14px 10px}
 #vetora-shell.portal-shell .hero-copy{display:contents}
 #vetora-shell.portal-shell .hero h1{grid-area:headline;font-size:26px;margin:0}
 #vetora-shell.portal-shell .hero p{grid-area:description}
 #vetora-shell.portal-shell .hero-art{height:112px}
}
@media(max-width:767px){#vetora-shell.shell-contained .shell-content{padding-bottom:70px}#vetora-shell.portal-shell.shell-contained .shell-content{padding-bottom:70px}}
@media(prefers-reduced-motion:reduce){#vetora-shell *,#vetora-shell *::before,#vetora-shell *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
@media(forced-colors:active){#vetora-shell button,#vetora-shell [role="button"],#vetora-shell [role="radio"],#vetora-shell [role="checkbox"],#vetora-shell input{border:1px solid ButtonText!important;forced-color-adjust:auto}#vetora-shell button:focus-visible,#vetora-shell [role="button"]:focus-visible,#vetora-shell input:focus-visible{outline:3px solid Highlight!important}}
`;
