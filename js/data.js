// طبقة البيانات: وضع التجربة (localStorage). ربط Supabase بيتضاف في المرحلة الجاية بنفس الدوال.
(function(){
const KEY="felefal_demo_v1";
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
function seed(){
  const c1=uid();
  const l=[
   ["مقدمة: إزاي تذاكر إنجليزي تالتة ثانوي",""],
   ["Unit 1: Vocabulary الجزء الأول",""],
   ["Unit 1: Grammar - Tenses",""],
   ["Unit 1: Reading skills",""]
  ].map((x,i)=>({id:uid(),course_id:c1,title:x[0],video:x[1],pdf_url:"",notes:"",ord:i+1,free:i===0}));
  const q={id:uid(),course_id:c1,lesson_id:l[2].id,title:"كويز Tenses",questions:[
    {q:"She ____ to school every day.",options:["go","goes","going","gone"],answer:1},
    {q:"They ____ football when it started to rain.",options:["play","played","were playing","have played"],answer:2},
    {q:"I have lived here ____ 2015.",options:["for","since","during","from"],answer:1}]};
  return {
    courses:[{id:c1,title:"الإنجليزي - تالتة ثانوي - الترم الأول",desc:"شرح مبسط لكل وحدات المنهج مع تدريبات وكويزات بعد كل درس.",grade:"الصف الثالث الثانوي"}],
    lessons:l,quizzes:[q],codes:[],students:[],enrollments:[],progress:[],attempts:[],questions:[],
    session:null,teacher:false,demo:true
  };
}
let S; try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!S.courses) S=seed();
const save=()=>localStorage.setItem(KEY,JSON.stringify(S));
const norm=p=>(p||"").replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\D/g,"");
function code(){const a="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";let s="";for(let i=0;i<8;i++)s+=a[Math.floor(Math.random()*a.length)];return s.slice(0,4)+"-"+s.slice(4)}
const D={
  demo:true,
  async me(){return S.session?S.students.find(s=>s.id===S.session)||null:null},
  isTeacher(){return !!S.teacher},
  async signup({name,phone,password}){
    phone=norm(phone); if(name.trim().length<3) throw "اكتب اسمك الثلاثي";
    if(!/^01[0125]\d{8}$/.test(phone)) throw "رقم الموبايل غير صحيح (11 رقم)";
    if(password.length<6) throw "الباسورد 6 حروف أو أرقام على الأقل";
    if(S.students.some(s=>s.phone===phone)) throw "الرقم ده مسجل قبل كده، سجل دخول";
    const st={id:uid(),name:name.trim(),phone,password,parent_token:uid()+uid(),created:Date.now()};
    S.students.push(st);S.session=st.id;S.teacher=false;save();return st},
  async login({phone,password}){
    phone=norm(phone);const st=S.students.find(s=>s.phone===phone&&s.password===password);
    if(!st) throw "الرقم أو الباسورد غلط"; S.session=st.id;S.teacher=false;save();return st},
  async teacherLogin(pw){ if(pw!=="teacher123") throw "الباسورد غلط (في وضع التجربة: teacher123)"; S.teacher=true;S.session=null;save()},
  async logout(){S.session=null;S.teacher=false;save()},
  async courses(){return S.courses},
  async course(id){return S.courses.find(c=>c.id===id)},
  async lessons(cid){return S.lessons.filter(l=>l.course_id===cid).sort((a,b)=>a.ord-b.ord)},
  async lesson(id){return S.lessons.find(l=>l.id===id)},
  async enrolled(sid,cid){return S.enrollments.some(e=>e.student_id===sid&&e.course_id===cid)},
  async redeem(sid,c){
    c=(c||"").trim().toUpperCase();const k=S.codes.find(x=>x.code===c);
    if(!k) throw "الكود غلط، اتأكد منه"; if(k.used_by) throw "الكود ده اتستخدم قبل كده";
    k.used_by=sid;k.used_at=Date.now();S.enrollments.push({student_id:sid,course_id:k.course_id});save();return k.course_id},
  async quizzesForCourse(cid){return S.quizzes.filter(q=>q.course_id===cid)},
  async quiz(id){return S.quizzes.find(q=>q.id===id)},
  async setDone(sid,lid,done){
    S.progress=S.progress.filter(p=>!(p.student_id===sid&&p.lesson_id===lid));
    if(done)S.progress.push({student_id:sid,lesson_id:lid,at:Date.now()});save()},
  async progress(sid){return S.progress.filter(p=>p.student_id===sid)},
  async submitAttempt(sid,qid,score,total){S.attempts.push({id:uid(),student_id:sid,quiz_id:qid,score,total,at:Date.now()});save()},
  async attempts(sid){return S.attempts.filter(a=>a.student_id===sid)},
  async ask(sid,lid,text){S.questions.push({id:uid(),student_id:sid,lesson_id:lid,text,answer:"",at:Date.now()});save()},
  async myQuestions(sid,lid){return S.questions.filter(q=>q.student_id===sid&&(!lid||q.lesson_id===lid))},
  async parentReport(token){
    const st=S.students.find(s=>s.parent_token===token); if(!st) return null;
    return {student:{name:st.name},
      enrollments:S.enrollments.filter(e=>e.student_id===st.id),
      progress:S.progress.filter(p=>p.student_id===st.id),
      attempts:S.attempts.filter(a=>a.student_id===st.id),
      lessons:S.lessons,quizzes:S.quizzes,courses:S.courses}},
  // المدرس
  async t_saveCourse(c){ if(c.id){Object.assign(S.courses.find(x=>x.id===c.id),c)}else{c.id=uid();S.courses.push(c)} save();return c},
  async t_delCourse(id){S.courses=S.courses.filter(c=>c.id!==id);S.lessons=S.lessons.filter(l=>l.course_id!==id);S.quizzes=S.quizzes.filter(q=>q.course_id!==id);save()},
  async t_saveLesson(l){ if(l.id){Object.assign(S.lessons.find(x=>x.id===l.id),l)}else{l.id=uid();l.ord=S.lessons.filter(x=>x.course_id===l.course_id).length+1;S.lessons.push(l)} save();return l},
  async t_delLesson(id){S.lessons=S.lessons.filter(l=>l.id!==id);save()},
  async t_saveQuiz(q){ if(q.id){Object.assign(S.quizzes.find(x=>x.id===q.id),q)}else{q.id=uid();S.quizzes.push(q)} save();return q},
  async t_delQuiz(id){S.quizzes=S.quizzes.filter(q=>q.id!==id);save()},
  async t_makeCodes(cid,n){const out=[];for(let i=0;i<n;i++){const k={code:code(),course_id:cid,used_by:null,created:Date.now()};S.codes.push(k);out.push(k)}save();return out},
  async t_codes(){return S.codes},
  async t_students(){return S.students.map(s=>({...s,enrollments:S.enrollments.filter(e=>e.student_id===s.id),done:S.progress.filter(p=>p.student_id===s.id).length,attempts:S.attempts.filter(a=>a.student_id===s.id)}))},
  async t_questions(){return S.questions.map(q=>({...q,student:(S.students.find(s=>s.id===q.student_id)||{}).name,lesson:(S.lessons.find(l=>l.id===q.lesson_id)||{}).title}))},
  async t_answer(id,text){S.questions.find(q=>q.id===id).answer=text;save()},
  async t_resetDemo(){S=seed();save()}
};
window.DB=D;
})();
