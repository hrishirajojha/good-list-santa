import requests, uuid, sys
B="https://good-list-santa--3qdn0mcy.preview.emergentagent.com/api"
r=0;f=0
def chk(n,c,extra=""):
    global r,f
    r+=1
    if c: print("PASS",n)
    else: f+=1; print("FAIL",n,extra)
def signin(n,e):
    j=requests.post(B+"/auth/signin",json={"name":n,"email":e}).json()
    return {"Authorization":"Bearer "+j["token"]}
s=uuid.uuid4().hex[:8]
e1=f"test_u1_{s}@example.com"; e2=f"test_u2_{s}@example.com"
h1=signin("TEST_U1",e1); h2=signin("TEST_U2",e2)
g=requests.get(B+"/groups",headers=h1).json()
chk("U1 fresh no groups/unlocked false", g["groups"]==[] and g["demo_unlocked"] is False, g)
chk("unlock", requests.post(B+"/demo/unlock",headers=h1).json().get("demo_unlocked") is True)
h1b=signin("TEST_U1",e1)
g=requests.get(B+"/groups",headers=h1b).json()
chk("unlock persists across token", g["demo_unlocked"] is True, g)
d=requests.post(B+"/demo",headers=h1b); chk("demo create 200", d.status_code==200, d.text)
d=d.json(); gid=d.get("id") or d.get("group",{}).get("id"); code=d.get("invite_code") or d.get("group",{}).get("invite_code")
print(d.keys() if isinstance(d,dict) else d)
g=requests.get(B+"/groups",headers=h1b).json()
chk("U1 lists demo", any(x["demo"] for x in g["groups"]) and g["demo_unlocked"])
real=requests.post(B+"/groups",headers=h1b,json={"name":"TEST_Real","budget":1000,"currency":"INR","exchange_date":"2026-12-24"})
chk("real create", real.status_code==200, real.text); rg=real.json()
# U2
g2=requests.get(B+"/groups",headers=h2).json()
chk("U2 no demo list & not unlocked", g2["groups"]==[] and g2["demo_unlocked"] is False, g2)
c=requests.get(f"{B}/groups/code/{code}"); chk("code 404", c.status_code==404 and "doesn't match" in c.text, c.text)
j=requests.post(B+"/groups/join",headers=h2,json={"code":code}); chk("join 404", j.status_code==404, j.text)
g2=requests.get(B+"/groups",headers=h2).json(); chk("no membership", g2["groups"]==[])
for p in ["","/santas-list","/my-match","/quiz","/quiz/me"]:
    x=requests.get(f"{B}/groups/{gid}{p}",headers=h2); chk("U2 GET demo"+p, x.status_code==404, x.status_code)
# real group
c=requests.get(f"{B}/groups/code/{rg['invite_code']}"); chk("real code 200", c.status_code==200)
j=requests.post(B+"/groups/join",headers=h2,json={"code":rg["invite_code"]}); chk("real join 200", j.status_code==200, j.text)
det=requests.get(f"{B}/groups/{rg['id']}",headers=h1b).json()
print([k for k in det.keys()])
inv=requests.post(f"{B}/groups/{rg['id']}/invites",headers=h1b,json={"emails":["delivered@resend.dev"]})
print("invite",inv.status_code,inv.text[:200])
det=requests.get(f"{B}/groups/{rg['id']}",headers=h1b).json()
chk("no demo pending invite in real", not any(i.get("demo") for i in det.get("pending_invites",det.get("invites",[]))), det.get("pending_invites"))
# owner demo
dd=requests.get(f"{B}/groups/{gid}",headers=h1b); chk("owner demo detail 200", dd.status_code==200)
print("demo pending", [i for i in dd.json().get("pending_invites",[])][:2])
rs=requests.post(f"{B}/groups/{gid}/reset-demo",headers=h1b); chk("reset demo 200", rs.status_code==200, rs.text)
rs=requests.post(f"{B}/groups/{rg['id']}/reset-demo",headers=h1b); chk("reset real 400", rs.status_code==400)
print(r-f,"/",r)
