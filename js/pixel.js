/* Pixel-Art-Sprites (Avatare, Figuren, Icons) als SVG */
window.Pixel = (() => {
  const PAL = {
    k: '#0b0b14', s: '#f2c19a', d: '#a86b45', h: '#3b2a1a', H: '#c9c9d6',
    y: '#ffd23d', w: '#ffffff', e: '#111111', r: '#ff3d4f', b: '#2f6bff',
    B: '#1c3f9e', g: '#8a8fa8', G: '#3dff8b', p: '#9b5cff', P: '#4b2398',
    c: '#3df2ff', o: '#ff8a3d', m: '#8a2234', n: '#222842', l: '#ff7fbf'
  };

  const S = {
    // ---- Spieler-Avatare ----
    helm: [
      '............', '....yyyy....', '...yyyyyy...', '..yyyyyyyy..',
      '.yyyyyyyyyy.', '..kssssssk..', '..ksessesk..', '..kssssssk..',
      '..kssmmssk..', '...kssssk...', '..oooooooo..', '.oooooooooo.'
    ],
    cap: [
      '............', '...rrrrrr...', '..rrrrrrrr..', '..rrrrrrrrrr',
      '..khhhhhhk..', '..kssssssk..', '..ksessesk..', '..kssssssk..',
      '..kssmmssk..', '...kssssk...', '..bbbbbbbb..', '.bbbbbbbbbb.'
    ],
    hoodie: [
      '...gggggg...', '..gggggggg..', '.gggddddggg.', '.ggdeddedgg.',
      '.ggddddddgg.', '.ggddmmddgg.', '.gggddddggg.', '..gggggggg..',
      '.gggggggggg.', '.gggggggggg.', '.ggggkkgggg.', '.gggggggggg.'
    ],
    robo: [
      '.....rr.....', '.....kk.....', '..gggggggg..', '..gkkkkkkg..',
      '..gkcggckg..', '..gkkkkkkg..', '..gggggggg..', '..gkwkwkwg..',
      '..gggggggg..', '....gggg....', '..cccccccc..', '.cccccccccc.'
    ],
    ninja: [
      '............', '...kkkkkk...', '..kkkkkkkk..', '..kkkkkkkkrr',
      '..kssssssk.r', '..ksessesk..', '..kkkkkkkk..', '..kkkkkkkk..',
      '...kkkkkk...', '....kkkk....', '..pppppppp..', '.pppppppppp.'
    ],
    gamer: [
      '...GGGGGG...', '..GGGGGGGG..', '.ckGGGGGGkc.', '.cksssssskc.',
      '.cksesseskc.', '.cksssssskc.', '..kssmmssk..', '..ckssssk...',
      '..c.kkkk....', '...c........', '..pppppppp..', '.pppppppppp.'
    ],
    shades: [
      '............', '...hhhhhh...', '..hhhhhhhh..', '..kssssssk..',
      '..kkkkkkkk..', '..kkksskkk..', '..kssssssk..', '..kssmmssk..',
      '...kssssk...', '...yyyyyy...', '..nnnynnnn..', '.nnnnnnnnnn.'
    ],
    alien: [
      '............', '..G......G..', '...G....G...', '..GGGGGGGG..',
      '.GGGGGGGGGG.', '.GkkGGGGkkG.', '.GkkGGGGkkG.', '.GGGGGGGGGG.',
      '..GGGkkGGG..', '...GGGGGG...', '..pppppppp..', '.pppppppppp.'
    ],
    // ---- Figuren ----
    oemer: [
      '............', '...BBBBBB...', '..BBBBBBBB..', '..BBBBBBBBBB',
      '..kddddddk..', '..kdeddedk..', '..kddddddk..', '..khhhhhhk..',
      '..kddmmddk..', '...kddddk...', '..bbbbbbbb..', '.bbbbbbbbbb.'
    ],
    dragan: [
      '....rrrr....', '..rrrrrrrr..', '..rrrrrrrr..', '..wwwwwwww..',
      '..kssssssk..', '..ksessesk..', '..kssssssk..', '..kgssssgk..',
      '..kgsmmsgk..', '...kggggk...', '..nnnnnnnn..', '.nnnnnnnnnn.'
    ],
    hilde: [
      '....HHHH....', '...HHHHHH...', '..HHHHHHHH..', '.HHssssssHH.',
      '.HkwkssskwkH', '.HHssssssHH.', '..kssmmssk..', '...kssssk...',
      '....kssk....', '..llllllll..', '.llllllllll.', '.llllwwllll.'
    ],
    zoe: [
      '..pppppppp..', '.pppppppppp.', 'cppssssssppc', 'cpksesseskpc',
      'cpksssssskpc', '.pkssmmsskp.', '.p.kssssk.p.', 'c...kkkk....',
      '.c..........', '..cccccccc..', '.cccccccccc.', '.cccccccccc.'
    ],
    kai: [
      '............', '....yyyy....', '...yyyyyy...', '..yyyyyyyy..',
      '.yyyyyyyyyy.', '..kssssssk..', '..ksessesk..', '..kssssssk..',
      '..kshhhhsk..', '...khhhhk...', '..oowwwwoo..', '.oooooooooo.'
    ],
    funk: [
      '.......c....', '......c.....', '.....c......', '..kkkkkkkk..',
      '..kggggggk..', '..kgkkkkgk..', '..kgkGGkgk..', '..kgkkkkgk..',
      '..kggggggk..', '..kgrgygGk..', '..kggggggk..', '..kkkkkkkk..'
    ],
    boss: [
      '..y..yy..y..', '..yy.yy.yy..', '..yyyyyyyy..', '..kkkkkkkk..',
      '.kPPPPPPPPk.', '.kPrrPPrrPk.', '.kPrrPPrrPk.', '.kPPPPPPPPk.',
      '.kPwPwPwPwk.', '..kPPPPPPk..', '.y.kkkkkk.y.', 'y..........y'
    ],
    // ---- Icons ----
    bolt: [
      '......yy', '.....yy.', '....yy..', '...yyyy.',
      '..yyyy..', '....yy..', '...yy...', '..yy....'
    ],
    flashlight: [
      '............', '..ggggggg.yy', '.gggggggggyy', '.gkgkgkgggyy',
      '.gggggggggyy', '..ggggggg.yy', '............'
    ],
    meter: [
      'kkkkkkkkkk', 'kyyyyyyyyk', 'kyccccccyk', 'kyckkkkcyk', 'kyccccccyk', 'kyyyyyyyyk',
      'kyy.kk.yyk', 'kyykkkkyyk', 'kyy.kk.yyk', 'kyyyyyyyyk', 'kyrryybbyk', 'kkkkkkkkkk'
    ],
    keycard: [
      'cccccccccccc', 'cwwwwwwwwwwc', 'cwyywwwwwwwc', 'cwyywkkkkkwc',
      'cwwwwwwwwwwc', 'cwkkkkkkkkwc', 'cwwwwwwwwwwc', 'cccccccccccc'
    ],
    fuse: ['gccccccg', 'gyyyyyyg', 'gccccccg'],
    fuseX: ['gnnnnnng', 'gyrn.nrg', 'gnnnnnng']
  };

  const AVATARS = ['helm', 'cap', 'hoodie', 'robo', 'ninja', 'gamer', 'shades', 'alien'];

  const cache = {};
  function svg(name, size = 48, cls = '') {
    const rows = S[name] || S.helm;
    const w = Math.max(...rows.map(r => r.length));
    const h = rows.length;
    const key = name;
    if (!cache[key]) {
      let rects = '';
      rows.forEach((row, y) => {
        [...row].forEach((ch, x) => {
          if (ch !== '.' && PAL[ch]) rects += `<rect x="${x}" y="${y}" width="1.05" height="1.05" fill="${PAL[ch]}"/>`;
        });
      });
      cache[key] = { rects, w, h };
    }
    const c = cache[key];
    return `<svg class="px ${cls}" viewBox="0 0 ${c.w} ${c.h}" width="${size}" height="${Math.round(size * c.h / c.w)}" shape-rendering="crispEdges" aria-hidden="true">${c.rects}</svg>`;
  }

  function avatar(i, size = 40, cls = '') {
    return svg(AVATARS[(i | 0) % AVATARS.length], size, cls);
  }

  return { svg, avatar, AVATARS };
})();
