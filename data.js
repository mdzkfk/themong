// 작품 자료. 작품을 더할 땐 여기에 한 칸만 넣고 _만들기/build.mjs 를 다시 돌린다.
// media: 'x' = m/x.mp4 + m/x.jpg, ['a','b'] = 그림 여러 장. watch: yt(여기서 재생) / hls(여기서 재생) / url(새 창)
const yt=(id,l)=>({l,yt:id}), out=(url,l)=>({l,url}), tube=(id,l)=>({l,url:'https://youtu.be/'+id}), hls=(k,l)=>({l,hls:k});
export const HALLS=[
 {id:'film',no:1,name:'AI 영화',works:[
  {id:'mago',t:'마고',k:'AI 장편영화 · 3부작 제작 중',line:'인류를 지운 AI, 마지막 희망은 전설 속 거인이었다',d:'AI가 세상을 지운 뒤, 아빠는 아기를 안고 잠든 거인을 찾아 떠납니다. 12분 단편으로 먼저 완성했고, 지금은 3부작 장편으로 만들고 있습니다.',r:'기획 · 연출 · 제작',media:'mago',watch:[hls('mago1','1부 티저'),hls('mago2','2부 티저')]},
  {id:'rain',t:'위로 내리는 비',k:'AI 재난 드라마 · 6부작 기획',line:'비가 하늘로 솟기 시작한 새벽, 땅 위의 것들이 떠오른다',d:'수문실의 두 사람은 어디부터 지킬지 선택해야 합니다. 6부작으로 기획한 드라마의 첫 화입니다.',r:'기획 · 연출 · 제작',media:'rain',watch:[tube('WoXcHTk8SQE','1화')],c:'XBRUSH(xbrush.ai)에서 제작 지원을 받아 만들었습니다.'},
  {id:'yulhae',t:'유리해',k:'AI 단편영화 · YULHAE',line:'바다 깊은 곳에서 만난 여인을 다시 찾아 뛰어든 남자',d:'바닷속에서 낯선 생명체에게 손을 내민 남자의 이야기입니다. 7분 길이의 단편입니다.',r:'기획 · 연출 · 제작',media:'yulhae',watch:[yt('tbnpR_u49wo','단편 보기')]},
  {id:'mirror',t:'MIRROR',k:'AI 단편영화',line:'거울에 손을 넣는 순간, 다른 세계가 열렸다',d:'거울 너머, 존재할 리 없는 또 다른 세계를 마주한 남자의 이야기입니다.',r:'기획 · 연출 · 제작',media:'mirror',watch:[yt('x7j9mjwmCUk','단편 보기')]}]},
 {id:'action',no:2,name:'액션 · 애니',works:[
  {id:'monster',t:'괴물인 나',k:'AI 액션 판타지 시리즈',line:'비 오는 밤, 한강 철교 위의 여자와 괴물',d:'한강 철교를 건너던 여자에게 믿기 힘든 일이 벌어집니다. 외전에서는 거꾸로 매달린 도시 아래, 구름 위의 싸움을 그렸습니다.',r:'기획 · 연출 · 제작',media:'monster',watch:[tube('z6740uXexUo','1화'),tube('2N9iZPEHn3E','2화'),tube('GizEPesTo0U','외전 1'),tube('nTgYpOZAH30','외전 2')],c:'Newtake(뉴테이크)에서 제작 지원을 받아 만들었습니다.'},
  {id:'roller',t:'롤러그녀',k:'AI 로맨틱 코미디 시리즈',line:'롤러스케이트를 탄 무심한 그녀와 강아지 베이의 산책',d:'그녀와 베이의 산책은 한 번도 평범하게 끝나지 않습니다. 본편 두 화와 액션 외전으로 이어 가고 있습니다.',r:'기획 · 연출 · 제작',media:'roller',watch:[tube('vMDEHxMmWKc','1화'),tube('hzIrpw1JV7U','2화')],c:'XBRUSH(xbrush.ai)에서 제작 지원을 받아 만들었습니다.'},
  {id:'bay',t:'베이 vs 거울 악령',k:'AI 캐릭터 애니메이션',line:'쉿, 주인이 깬다',d:'잠든 주인을 깨우지 않으려고, 강아지 베이가 소리 없이 악령과 맞섭니다. 베이는 실사풍 드라마와 애니메이션을 오가는 더몽의 캐릭터입니다.',r:'기획 · 캐릭터 · 연출 · 제작',media:'bay',watch:[tube('TUYlpEM6JYM','영상 보기')],c:'Newtake(뉴테이크)에서 제작 지원을 받아 만들었습니다.'}]},
 {id:'drama',no:3,name:'숏폼 드라마',works:[
  {id:'dad',t:'돌아온 아빠',k:'30초 극장 · 1화 유튜브 조회 54만',line:'집을 나갔던 아빠가 밥상 앞에 다시 앉은 날',d:'휴대폰 세로 화면에 맞춰 네 화로 나누어 공개한 가족 드라마입니다.',r:'기획 · 연출 · 제작 · 채널 운영',media:'v_dad',watch:[yt('6EeHHamZmrg','1화')],c:'러다이트(Ludyte)에서 제작 지원을 받아 만들었습니다.'},
  {id:'chuk',t:'축의금 3만 원',k:'30초 극장 · 1화 인스타 조회 53만',line:'손녀 결혼식에 3만 원을 들고 온 노인',d:'쫓겨난 노인이 누구인지는 마지막에 밝혀집니다. 30초씩 이어지는 여덟 화짜리 드라마입니다.',r:'기획 · 연출 · 제작 · 채널 운영',media:'v_chuk',watch:[out('https://www.instagram.com/reel/DfWBHTdCl_A/','인스타에서 보기')]},
  {id:'kim',t:'김장하는 날',k:'30초 극장 · 1화 유튜브 조회 7.7만',line:'시어머니가 며느리의 김치를 쏟아 버린 진짜 이유',d:'가족이라면 한 번쯤 겪어 본 순간에서 시작해, 마지막에 마음을 뒤집는 여덟 화짜리 드라마입니다.',r:'기획 · 연출 · 제작 · 채널 운영',media:'v_kim',watch:[yt('ITHJt4modJ0','1화')]}]},
 {id:'ad',no:4,name:'광고 · 브랜드',works:[
  {id:'tile',t:'타일의 하루',k:'AI 스토리 광고 · 66초',line:'묵묵히 타일을 붙이던 남자에게 아이가 다가온 이유',d:'제품 설명을 앞세우지 않고, 일하는 사람의 하루를 보여 주는 광고입니다.',r:'기획 · 연출 · 제작',media:'tile',watch:[hls('tm1','광고 보기')]},
  {id:'hun',t:'영훈이가 현장으로 향하는 이유',k:'AI 스토리 광고 · 39초',line:'모두가 아는 공사장 사진 한 장을 이야기로',d:'주머니 속 사진 한 장이 하루를 버티게 합니다. 익숙한 이미지를 이야기가 있는 광고로 다시 만들었습니다.',r:'기획 · 연출 · 제작',media:'hun',watch:[hls('tm2','광고 보기')]},
  {id:'dev',t:'개발자의 하루',k:'AI 브랜드 필름 · 110초',line:'모니터 안에서 버그와 싸우는 개발자',d:'"거의 다 됐어요"라는 말 뒤에서 벌어지는 일을 SF 액션으로 그렸습니다.',r:'기획 · 연출 · 제작',media:'dev',watch:[yt('hIyysDt_O3M','필름 보기')]}]},
 {id:'live',no:5,name:'실사',works:[
  {id:'lucifer',t:'닥터 루시퍼',k:'숏폼 드라마 · 52부작 · 2026.02',line:'아름다움을 위해 악마 같은 의사와 계약한 여자',d:'제작총괄과 연출을 맡았습니다. 2026년 2월 아이치이, 릴숏 등 5개 플랫폼에 공개됐습니다.',r:'제작총괄 · 연출',media:'lucifer',watch:[yt('3zG-Yu8kuLo','공식 예고편'),hls('bts','촬영 현장')],img:['m/team.jpg']},
  {id:'daughter',t:'내 딸의 최애가 나한테 빠졌다',k:'숏폼 드라마 · 50부작 · 2026.12',line:'2026년 12월, 비글루에서 공개',d:'50부작 숏폼 드라마의 연출을 맡았습니다. 화면은 촬영 현장입니다.',r:'연출',media:['daughter1','daughter2'],watch:[]},
  {id:'passion',t:'나는 열정스럽기만 해',k:'단편영화 · 16분 36초 · 2025',line:'배우를 꿈꾸며 대리운전으로 하루를 버티는 호석',d:'같은 시간을 견디는 이들에게 건네는 묵묵한 공감의 이야기입니다.',r:'각본 · 연출',media:['passion1','passion2','passion3','passion4','passion5','passion6'],watch:[],img:['m/passion_poster.jpg']},
  {id:'mong',t:'몽필름',k:'실사 웹드라마 · 숏폼 채널',line:'배우와 함께 찍는 실사 작품들',d:'웹드라마 《죽었는지 몰랐어》 7부작은 인스타그램 조회 80만 이상으로 보도됐습니다(2025년 7월). 숏폼 시리즈 「난 오늘 이 말을 꼭 해야겠어」도 이곳에서 볼 수 있습니다.',r:'각본 · 연출 · 제작',media:'mong',watch:[yt('WwznI0eNd7c','난 오늘 이 말을 꼭 해야겠어'),yt('4gzMMC7POt0','죽었는지 몰랐어')]}]},
 {id:'game',no:6,name:'게임 · 앱',works:[
  {id:'dragon',t:'ARE YOU A DRAGON?',k:'브라우저 3D 액션 게임 · 시험판 공개 중',line:'와이번을 타고 날아올라, 재앙룡을 끌어내려라',d:'하늘에서 용 떼와 싸우고 재앙룡을 성채로 떨어뜨린 뒤 폭풍 속에서 결판을 냅니다. 설치 없이 컴퓨터 브라우저에서 바로 열립니다.',r:'기획 · 디자인 · 개발',media:'dragon',watch:[out('https://mdzkfk.github.io/are-you-a-dragon/','게임 해 보기 (컴퓨터)')]},
  {id:'byeol',t:'별 건너기',k:'캐주얼 게임 · 전체이용가',line:'화면 한 번 눌러 별에서 별로',d:'별 둘레를 돌다가 딱 맞는 순간에 눌러 다음 별로 건너갑니다. 여덟 개의 하늘과 끝없는 하늘이 있습니다.',r:'기획 · 디자인 · 개발',media:['byeol1','byeol2'],watch:[out('https://mdzkfk.github.io/byeol-geonneogi/','게임 해 보기')]},
  {id:'tteok',t:'떡잔치',k:'퍼즐 게임',line:'떨어뜨리고 합쳐서 잔칫상 완성',d:'같은 떡을 합쳐 더 큰 떡을 만드는 퍼즐입니다. 캐릭터 그림과 난이도 설계, 개발까지 맡았습니다.',r:'기획 · 디자인 · 개발',media:['tteok1'],watch:[out('https://mdzkfk.github.io/tteokjanchi/','게임 해 보기')]},
  {id:'saju',t:'영화로 보는 사주',k:'토스 미니앱',line:'내 사주가 영화 한 편이 된다면',d:'생년월일을 넣으면 사주를 나만의 영화 포스터와 줄거리, 명장면으로 풀어 줍니다.',r:'기획 · 디자인 · 개발',media:['saju1'],watch:[out('https://tossminiapp.com/d/saju-cinema/launch?referrer=appsintoss.common_module_share','토스에서 열기')]}]}
];
// 관에는 걸지 않고 전체 작품 목록에만 넣는 것
export const MORE=[
 {hall:3,t:'수능 도시락',k:'30초 극장',img:'m/suneung_s.jpg',url:'https://www.youtube.com/shorts/ZWy5nG4sg_A'},
 {hall:3,t:'베이의 하루',k:'강아지 시점 숏폼 시리즈',img:'m/bayday_s.jpg',url:'https://www.youtube.com/shorts/bNyYYalHHoM'},
 {hall:4,t:'러다이트 크루일지',k:'AI 캐릭터 제작기 시리즈',img:'m/ludyte_s.jpg',url:'https://youtu.be/he3bWI-MKGU'},
 {hall:4,t:'변신템',k:'쇼핑 쇼츠 채널 운영',img:'m/byeonsin_s.jpg',url:'https://www.youtube.com/channel/UCo5kHDKh_Dbdff7xiMx0VZw'}
];
