/* Actual audited ship artwork only. Mechanics are independent. Immutable shared classic/module source. */
(function(root){
 if(root.JVSHIPRIGCATALOG)return;
 const freeze=o=>{for(const v of Object.values(o))if(v&&typeof v==='object')freeze(v);return Object.freeze(o)};
 const catalog={
  hyeopseon:{native:'square',alternates:{triangle:{base:'hyeopseon.glb',file:'hyeopseon-triangle-v2.glb?v=f63044fa7e87',refMin:[-.17625203728675842,-.44711416959762573,-.49987098574638367],refMax:[.17569255828857422,.44720572233200073,.499623566865921],boundAxes:[1,2]}}},
  guangchuan:{native:'square',alternates:{}},fuchuan:{native:'square',alternates:{triangle:{base:'fuchuan.glb',file:'fuchuan-triangle-v2.glb?v=e38bded44b7e',refMin:[-0.260907536802917, -0.00015832716129626778, -0.5001623034477234],refMax:[0.25998056536737013, 0.8670115202065408, 0.5002444982528687],boundAxes:[1,2]}}},sekibune:{native:'square',alternates:{triangle:{base:'sekibune.glb',file:'sekibune-triangle-v2.glb?v=9ac1312fd118',refMin:[-.5,.00041010711345557116,-.23291424994464394],refMax:[.5002501010894775,.719392334078404,.23297573213572975],boundAxes:[0,1]}}},
  caravel:{native:'triangle',alternates:{}},dhow:{native:'triangle',alternates:{}},galley:{native:'triangle',alternates:{}},
  atakebune:{native:"square",alternates:{}},
  baochuan:{native:"square",alternates:{}},
  byeongseon:{native:"square",alternates:{}},
  carrack:{native:"square",alternates:{}},
  cheolli:{native:"square",alternates:{}},
  cog:{native:"square",alternates:{}},
  fluyt:{native:"original",alternates:{}},
  frigate:{native:"mixed",alternates:{}},
  galleass:{native:"triangle",alternates:{}},
  galleon:{native:"original",alternates:{}},
  geobukseon:{native:"square",alternates:{triangle:{base:"geobukseon.glb",file:"geobukseon-triangle-v2.glb?v=7f60859f0ee9",refMin:[-0.5003122091293335, 3.712659949645092e-05, -0.2735470173914053],refMax:[0.4994205832481384, 0.8028560897584192, 0.2742053804952719],boundAxes:[0,1,2]}}},
  indiaman:{native:"original",alternates:{}},
  jong:{native:"square",alternates:{}},
  jounseon:{native:"square",alternates:{triangle:{base:"jounseon.glb",file:"jounseon-triangle-v2.glb?v=3ce78f93b481",refMin:[-0.500914454460144, -0.4037630002386646, -0.21799092383060295],refMax:[0.4996604919433594, 0.4037630002386646, 0.21830824405822594],boundAxes:[0,1,2]}}},
  kobaya:{native:"square",alternates:{triangle:{base:"kobaya.glb",file:"kobaya-triangle-v2.glb?v=62ae1a30aa67",refMin:[-0.24902866571112978, 9.933911111825733e-05, -0.49958935379981995],refMax:[0.24896980612441408, 0.5587690690920067, 0.4999154806137085],boundAxes:[0,1,2]}}},
  korakora:{native:"triangle",alternates:{}},
  maengseon:{native:"square",alternates:{}},
  panokseon:{native:"square",alternates:{}},
  pinnace:{native:"mixed",alternates:{}},
  prau:{native:"triangle",alternates:{}},
  sambuk:{native:"triangle",alternates:{}},
  shachuan:{native:"square",alternates:{}},
  shipofline:{native:"mixed",alternates:{}},
  shuinsen:{native:"square",alternates:{}},
  yeoldu:{native:"square",alternates:{}}
 };
 root.JVSHIPRIGCATALOG=freeze(catalog);
})(globalThis);
