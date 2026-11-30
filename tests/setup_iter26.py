import requests, json, time
from datetime import date, timedelta
B = open('/app/frontend/.env').read().split('REACT_APP_BACKEND_URL=')[1].split()[0] + '/api'
ts = str(int(time.time()))
def H(t): return {'Authorization': 'Bearer '+t}
def signin(n, e):
    r = requests.post(B+'/auth/signin', json={'name': n, 'email': e}); r.raise_for_status(); d = r.json(); return d['token'], d['user']
def setup(label, days):
    users = {}
    for k in ['org','m1','m2']:
        em = f"test_{label}_{k}_{ts}@example.com"
        t,u = signin(f"TEST_{label}_{k}", em); users[k] = {'token':t,'email':em,'name':f"TEST_{label}_{k}",'id':u['id']}
    ed = (date.today()+timedelta(days=days)).strftime('%Y-%m-%d')
    g = requests.post(B+'/groups', headers=H(users['org']['token']), json={'name':f'TEST_{label} {ts}','budget':1000,'currency':'INR','exchange_date':ed})
    print(label,'create',g.status_code, ed); g=g.json(); gid=g['id']
    qs = [{'text':f'Q{i}?','answers':[{'text':'Nice','score':2},{'text':'Meh','score':1},{'text':'Naughty','score':0}]} for i in range(1,4)]
    print(' quiz', requests.put(B+f'/groups/{gid}/quiz', headers=H(users['org']['token']), json={'questions':qs,'pass_pct':50}).status_code)
    print(' publish', requests.post(B+f'/groups/{gid}/quiz/publish', headers=H(users['org']['token'])).status_code)
    for k in ['m1','m2']:
        print(' join', k, requests.post(B+'/groups/join', headers=H(users[k]['token']), json={'code':g['invite_code']}).status_code)
    r = requests.post(B+f'/groups/{gid}/draw', headers=H(users['org']['token']), json={'force':True}); print(' draw', r.status_code, r.text[:100])
    return {'gid':gid,'date':ed,'users':users}
st = {'d12': setup('d12',12), 'd1': setup('d1',1), 'd0': setup('d0',0)}
json.dump(st, open('/tmp/iter26_state.json','w'))
