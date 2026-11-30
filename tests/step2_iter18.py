import requests, json, sys
S = json.load(open('/tmp/iter18_state.json'))
B = open('/app/frontend/.env').read().split('REACT_APP_BACKEND_URL=')[1].split()[0] + '/api'
H = lambda k: {'Authorization':'Bearer '+S['users'][k]['token']}
gid=S['gid']
who = sys.argv[1]; mode = sys.argv[2]  # good/bad
q = requests.get(B+f'/groups/{gid}/quiz', headers=H(who)).json()['quiz']
ans=[]
for qq in q['questions']:
    want = 'Nice' if mode=='good' else 'Naughty'
    ans.append(next(a['id'] for a in qq['answers'] if a['text']==want))
r = requests.post(B+f'/groups/{gid}/quiz/submit', headers=H(who), json={'answers':ans}); print(r.status_code, r.text)
