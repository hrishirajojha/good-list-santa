import requests, json, time, sys
B = open('/app/frontend/.env').read().split('REACT_APP_BACKEND_URL=')[1].split()[0] + '/api'
ts = str(int(time.time()))
def signin(n, e):
    r = requests.post(B+'/auth/signin', json={'name': n, 'email': e}); r.raise_for_status()
    d = r.json(); return d['token'], d['user']
def H(t): return {'Authorization': 'Bearer '+t}
res = {}
users = {}
for key, name in [('A','TEST_Olivia Organiser'),('B','TEST_Saumya Chaudhary'),('C','TEST_Carl Bad')]:
    email = f"test_{key.lower()}_{ts}@example.com"
    t,u = signin(name,email); users[key] = {'token':t,'user':u,'email':email,'name':name}
A = users['A']
g = requests.post(B+'/groups', headers=H(A['token']), json={'name':'TEST_Group '+ts,'budget':1000,'currency':'INR','exchange_date':'2030-12-24'}); print('create', g.status_code); g=g.json()
gid = g['id']; code = g['invite_code']; print(gid, code)
qs = [{'text':f'Q{i}?','answers':[{'text':'Nice','score':2},{'text':'Meh','score':1},{'text':'Naughty','score':0}]} for i in range(1,4)]
print('quiz save', requests.put(B+f'/groups/{gid}/quiz', headers=H(A['token']), json={'questions':qs,'pass_pct':50}).status_code)
print('publish', requests.post(B+f'/groups/{gid}/quiz/publish', headers=H(A['token'])).status_code)
for k in 'BC':
    print('join', k, requests.post(B+'/groups/join', headers=H(users[k]['token']), json={'code':code}).status_code)
# Pre-quiz checks
sl = requests.get(B+f'/groups/{gid}/santas-list', headers=H(A['token'])).json()
print('SANTAS LIST pre-quiz: quizmaster', sl['quizmaster'], 'pending', [p['name'] for p in sl['pending']])
q = requests.get(B+f'/groups/{gid}/quiz', headers=H(users['B']['token'])).json()['quiz']
print(json.dumps(q)[:400])
json.dump({'gid':gid,'code':code,'users':users,'qs':q}, open('/tmp/iter18_state.json','w'))
