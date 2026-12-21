import {ownerBrand} from '@/ui/owner-theme';
const source=(value:any):string=>typeof value==='string'?value:value.uri??value.default;
const icons={
 calendar:source(require('../../assets/vetora-home/icon-calendar.png')),
 heart:source(require('../../assets/vetora-home/icon-heart.png')),
 home:source(require('../../assets/vetora-home/icon-home.png')),
 clinic:source(require('../../assets/vetora-home/icon-clinic.png')),
 person:source(require('../../assets/vetora-home/icon-person.png')),
 file:source(require('../../assets/vetora-home/icon-file.png')),
 paw:source(require('../../assets/vetora-home/icon-paw.png')),
 search:source(require('../../assets/vetora-home/icon-search.png')),
 check:source(require('../../assets/vetora-home/icon-check.png')),
};

/** Decorative artwork: the surrounding control or benefit supplies its label. */
export function DimensionalIcon({name}:{name:keyof typeof icons}){
 return <img className="dimensional-icon" src={icons[name]} alt="" aria-hidden="true" width={38} height={38}/>;
}

export const discoveryHomeArtworkCSS=`
#vh-home .dimensional-icon{display:block;width:38px;height:38px;object-fit:contain;flex:none}
#vh-home .nav-link .nav-icon{width:38px;height:38px;background:transparent;box-shadow:none;border-radius:0;flex:none}
#vh-home .benefit .benefit-icon{width:38px;height:38px;background:transparent;border:0;box-shadow:none;flex:none}
#vh-home .promo .promo-icon{width:48px;height:48px;background:transparent;box-shadow:none}
#vh-home .promo .promo-icon .dimensional-icon{width:48px;height:48px}
#vh-home .quick-strip .quick-icon{width:42px;height:42px;background:transparent;box-shadow:none;flex:none}
#vh-home .side-login .dimensional-icon{width:30px;height:30px}
#vh-home .mobile-bottom .dimensional-icon{width:30px;height:30px}

/* The current dog/cat artwork is transparent; preserve its actual alpha edges. */
#vh-home .hero{background:#f2f7fb}
#vh-home .hero::after{display:none}
#vh-home .hero-art{mix-blend-mode:normal;opacity:1;mask-image:none}

/* Brand tones sampled from the original logo; cyan has a darker text variant. */
#vh-home{--brand-navy:${ownerBrand.navy};--brand-cyan:${ownerBrand.cyan};--brand-deep:${ownerBrand.deep};--brand-text:${ownerBrand.text};--brand-mist:${ownerBrand.mist};--blue:var(--brand-navy);--blue2:var(--brand-cyan)}
#vh-home .login-btn{min-height:44px;padding:0 18px;gap:8px;border:1px solid #bfdce4;border-radius:14px;background:linear-gradient(135deg,#fff,var(--brand-mist));color:var(--brand-deep);font-weight:750;box-shadow:0 2px 7px #0848780a;transition:background .15s,border-color .15s,box-shadow .15s}
#vh-home .login-btn .dimensional-icon{width:28px;height:28px}
#vh-home .login-btn:hover{filter:none;background:#e4f2f6;border-color:#8fc3d0;box-shadow:0 3px 9px #08487812}
#vh-home .login-btn:active{background:#d7ebf0;box-shadow:inset 0 1px 3px #08487812}
#vh-home button:focus-visible,#vh-home a:focus-visible,#vh-home input:focus-visible{outline:3px solid var(--brand-cyan);outline-offset:3px}
#vh-home .primary{background:linear-gradient(115deg,var(--brand-navy),var(--brand-deep));box-shadow:inset 0 1px 0 #ffffff33,0 5px 12px #08487826}
#vh-home .tab.selected{background:var(--brand-navy);box-shadow:0 3px 8px #20408820}
#vh-home .nav-link.active{background:linear-gradient(110deg,#e0edf4,#edf5f8);color:var(--brand-navy)}
#vh-home .nav-link:hover{background:#edf5f8}
#vh-home .hero-cta .outline{color:var(--brand-navy);border-color:#c7dce8}
#vh-home .search-row{border-color:#b8d7e2;box-shadow:0 8px 20px #08487812}
#vh-home .search-field,#vh-home .search-location,#vh-home .filter,#vh-home .more,#vh-home .clinic-site{color:var(--brand-navy)}
#vh-home .search-location{border-color:#d8e8ed}
#vh-home .promo{background:linear-gradient(140deg,#f2f7fb,#e5f1f5 67%,#daecf2);border-color:#d6e7ee}
#vh-home .side-login{color:var(--brand-deep);border-color:#d3e4eb;box-shadow:0 4px 10px #0848780d}
#vh-home .mobile-bottom .nav-link.active{color:var(--brand-navy)}
@media(max-width:600px){#vh-home .login-btn{padding:0 14px;min-height:44px}}
@media(prefers-reduced-motion:reduce){#vh-home .login-btn{transition:none}}
`;
