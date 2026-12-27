const paths = {
  info:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M11 11h1v6m-1.5 0h3M12 7.4v.2',
  gear:'M10 2h4l.6 2.6 1.9.8 2.3-1.3 2.7 3-1.4 2.2.7 1.7 2.2.7-.4 3.5-2.5.3-1.1 1.6.8 2.4-3.2 2-2-1.7-2 .3-1.3 2.1-3.6-1 .1-2.6-1.5-1.2-2.6.4-1.5-3.6L4 12.7V11L1.8 9.4l1.6-3.5 2.7.5L7.6 5l.2-2.1zM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  grid:'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
  detail:'M2 5h20v14H2z M15 5v14',
  sidebar:'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2z M9 4v16M5 8h1M5 11h1M5 14h1',
  cube:'M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5 M12 12v10',
  heart:'M12 21C9 18 2 13 2 8a5.4 5.4 0 0 1 10-2 5.4 5.4 0 0 1 10 2c0 5-7 10-10 13z',
  film:'M3 4h18v16H3z M7 4v16M17 4v16M3 8h4M3 12h4M3 16h4M17 8h4M17 12h4M17 16h4',
  album:'M2 8h20v13H2z M5 5h14M8 2h8',
  bone:'M12 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM5 10h14M12 8v7M12 15l-4 6m4-6 4 6',
  search:'M17 10.5a6.8 6.8 0 1 1-13.6 0 6.8 6.8 0 1 1 13.6 0M15.5 15.5l5.4 5.4',
  code:'M7 7 2 12l5 5M17 7l5 5-5 5M14 4l-4 16',
  file:'M6 3h8l4 4v14H6zM14 3v4h4',
  reset:'M3 10a9 9 0 1 1 1 7M3 4v6h6',
  book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  back:'M15 5l-7 7 7 7',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
  play:'M7 4v16l13-8z',
  pause:'M6 5h3v14H6zM15 5h3v14h-3z',
  Idle:'M2 12h5l3-7 4 14 3-7h5',
  Drive:'M3 7h7M2 12h18m-6-6 6 6-6 6M3 17h7',
  TurnLeft:'M19 20v-7q0-5-5-5H4m5-5L4 8l5 5',
  TurnRight:'M5 20v-7q0-5 5-5h10m-5-5 5 5-5 5',
  Brake:'M5 4q-6 8 0 16m14-16q6 8 0 16M12 9v4m0 3v.2M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
  WindUp:'M12 11c-6 0-9 0-9-4a4 4 0 0 1 8 0l1 4 1-4a4 4 0 0 1 8 0c0 4-3 4-9 4v10h4m-4-4h3',
};
export function icon(name) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',Object.hasOwn(paths,name)?paths[name]:paths.film);
  if (name==='play'||name==='pause') path.setAttribute('fill','currentColor');
  svg.append(path);
  return svg;
}
