from flask import Flask, request, send_from_directory, session, abort, redirect
from pathlib import Path
from urllib.parse import urlparse
import os, sqlite3, secrets, json
app = Flask(__name__,static_folder=None)
app.secret_key=os.environ['APP_SECRET']
app.config.update(MAX_CONTENT_LENGTH=500000,SESSION_COOKIE_NAME='shortlink',SESSION_COOKIE_SAMESITE='Lax')
def db():
    con=sqlite3.connect(os.environ.get('DB_PATH','data.sqlite'))
    con.execute('CREATE TABLE IF NOT EXISTS links (code TEXT PRIMARY KEY, owner TEXT, url TEXT, hits INTEGER DEFAULT 0)')
    return con

@app.get('/')
@app.get('/<path:path>')
def home(path='index.html'):
    return send_from_directory('public',path)

@app.route('/api',methods=['GET','POST'])
def api():
    owner=session.setdefault('uid',secrets.token_hex(24))
    with db() as con:
        if request.method=='POST':
            d=request.get_json()
            if 'remove' in d:
                con.execute('DELETE FROM links WHERE owner=? AND code=?',(owner,d['remove']))
            else:
                url=d.get('url','')
                if len(url)>2000 or urlparse(url).scheme not in ['http','https'] or not urlparse(url).hostname:abort(400)
                con.execute('INSERT INTO links(code,owner,url) VALUES (?,?,?)',(secrets.token_urlsafe(6),owner,url))
        links=con.execute('SELECT code,url,hits FROM links WHERE owner=? ORDER BY rowid DESC',(owner,))
        return dict(links=[dict(code=c,url=u,hits=h) for c,u,h in links])
@app.get('/s/<code>')
def follow(code):
    from markupsafe import escape
    with db() as con:
        result=con.execute('SELECT url FROM links WHERE code=?',(code,)).fetchone()
        if not result:abort(404)
        con.execute('UPDATE links SET hits=hits+1 WHERE code=?',(code,))
        link=escape(result[0])
        return f'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Shortlink</title><link rel="stylesheet" href="/ui.css"><main style="--ink:#ff9db3"><section class="panel"><h1>Leaving Shortlink</h1><p>Check the destination before continuing.</p><p>{link}</p><a rel="noreferrer" class="btn primary" href="{link}">Continue</a></section></main>'
