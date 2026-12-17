// Small original line symbols, embedded so the HUD never waits on a font.
const paths={
 workshop:'M3 21V10l6 3V9l6 4V4h4l2 17H3Zm4-5v2m4-2v2m4-2v2',
 grid:'M3 3h18v18H3ZM9 3v18M15 3v18M3 9h18M3 15h18',
 back:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M2 12h20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20M4 6q8 4 16 0M4 18q8-4 16 0',
 farms:'M12 22V9m0 9C6 18 3 15 3 10c6 0 9 3 9 8Zm0-4c0-5 3-8 9-8 0 5-3 8-9 8ZM12 9C8 7 9 4 12 2c3 2 4 5 0 7Z',
 services:'M3 21V7h5V3h8v4h5v14H3ZM9 12h6m-3-3v6M10 21v-3h4v3',
 industry:'M2 21V10l6 3V9l6 4V4h4l2 17H2Zm4-4h1m3 0h1m3 0h1',
 buildings:'M2 11l10-8 10 8M5 10v11h14V10M10 21v-8h4v8M16 6V3h3v6',
 ways:'M3 21 9 3h6l6 18M12 4v3m0 3v4m0 3v4',
 shops:'M4 12v9h16v-9M3 4h18l1 6q-2.5 4-5 0-2.5 4-5 0-2.5 4-5 0-2.5 4-5 0ZM7 10l1-6m9 6-1-6m-4 6V4M9 21v-6h6v6',
 garden:'M12 21V11m0 5-4-3m4 1 4-4M7 17a5 5 0 0 1-2-9 7 7 0 0 1 14 0 5 5 0 0 1-2 9M5 21h14',
 monument:'m2 9 10-6 10 6H2Zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20M12 6v.2',
 remove:'m3 13 10-10 8 8-10 10H8l-5-5zm4-4 8 8m-5 4h12',
 undo:'M9 5 3 11l6 6M3 11h11q8 0 6 9',
 redo:'m15 5 6 6-6 6m6-6H10q-8 0-6 9',
 stats:'M3 3v18h18M7 17v-5m5 5V6m5 11V9',
 overview:'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M7 12l5-4 5 4-5 4Z',
 focus:'M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M12 2v6m0 8v6M2 12h6m8 0h6',
 district:'m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2Zm6-2v16m6-14v16',
 post:'M5 3h14v12H5zM5 4l7 6 7-6M2 19h10m3-2 4 2-4 2',
 studio:'m5 21 7-17 7 17M12 2v6M5 13q7 7 14 0M9 7h6',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 left:'M7 4 2 9l5 5M2 9h12a6 6 0 1 1 0 12h-3',
 right:'m17 4 5 5-5 5m5-5H10a6 6 0 1 0 0 12h3',
 prev:'m15 5-7 7 7 7',more:'m9 5 7 7-7 7',
 nav:'m4 3 16 7-7 3-3 7Z',people:'M8 4a3 3 0 1 0 .1 0M2 19v-2a6 5 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m2 3q5 0 5 6',
 day:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 down:'m6 9 6 6 6-6',tools:'M5 3h14l-3 6 5 11H3L8 9Zm3 6h8',
 route:'M3 5h10q6 0 6 6v8M15 16l4 4 4-4',free:'M2 18C4 3 14 2 10 13s6 9 12-8'
}
export const icon=(id,size=18)=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>'
export function toolButton(act,label,graph=act,cls=''){
 return '<button type="button" data-act="'+act+'" aria-label="'+label+'" title="'+label+'" class="tool '+cls+'">'+icon(graph)+'</button>'
}
const pigments=[
 '<path fill="#825330" d="M4 13 16 4q6-1 6 6L9 21Z"/><path fill="#ce8d4d" d="M4 13 16 4l4 1-13 11Z"/><circle fill="#ffd291" cx="6" cy="17" r="4.4"/><circle fill="#b37340" cx="6" cy="17" r="2"/>',
 '<path fill="#a2b3af" d="m1 17 4-9 8-5 7 4 3 11-12 3Z"/><path fill="#dae2ce" d="m5 8 8-5 7 4-8 6Z"/><path fill="#6a7a7e" d="m12 13 8-6 3 11-12 3Z"/>',
 '<path fill="#af5137" d="M1 11 14 4l9 4v7l-13 7-9-4Z"/><path fill="#f5a06a" d="M1 11 14 4l9 4-13 7Z"/><path fill="#dc724c" d="M1 11l9 4v7l-9-4Z"/>',
 '<path fill="#818fa1" d="m1 16 4-6 13-6 5 9-14 7Z"/><path fill="#c7dbe1" d="m5 10 13-6 2 2-12 6Z"/><path fill="#536271" d="m8 12 12-6 3 7-14 7Z"/>',
 '<circle fill="#d48422" cx="12" cy="13" r="10"/><circle fill="#ffce55" cx="12" cy="11" r="9"/><circle fill="#c57a14" cx="12" cy="11" r="6.4"/><path fill="#ffdc7d" d="m12 5 4.5 6-4.5 6-4.5-6Z"/>'
]
export const resource=i=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22">'+pigments[i]+'</svg>'
