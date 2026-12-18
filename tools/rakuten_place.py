"""
楽天（A8.net）の商品カードを、ページに差しこむスクリプト。
- リンクのコードは tools/rakuten_items.json（A8の管理画面で、サイト「かべノート」用に作ったものを1文字も変えずに保存）から使う
- 差しこんだ場所は <!--pr:名前--> … <!--/pr:名前--> の目印で囲むので、何度実行しても同じ結果になる
"""
import json, os, re, html

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PUB = os.path.join(ROOT, 'public')
ITEMS = {d['id']: d for d in json.load(open(os.path.join(ROOT, 'tools', 'rakuten_items.json'), encoding='utf-8'))}

def yen(p):
    n = re.sub(r'[^\d]', '', p)
    return f'{int(n):,}円' + ('〜' if ('～' in p or '〜' in p) else '')

def jdate(at):
    y, m, d = at.split('/')
    return f'{int(y)}年{int(m)}月{int(d)}日'

def card(item_id, name, note, label='楽天市場'):
    it = ITEMS[item_id]
    img = it['img'].replace('_ex=64x64', '_ex=128x128')
    return (f'<a class="pr-item" href="{html.escape(it["url"])}" rel="nofollow sponsored noopener" target="_blank">'
            f'<img src="{html.escape(img)}" width="96" height="96" alt="" loading="lazy">'
            f'<span class="pr-iname">{name}</span>'
            f'<span class="pr-iprice">{label}：{yen(it["price"])}<small>（{jdate(it["at"])}時点）</small><span class="pr-inote">{note}</span></span></a>')

def items_html(key, items, label='楽天市場'):
    px = ITEMS[items[0][0]]['px']
    return (f'<!--pr:{key}--><div class="pr-items">' + ''.join(card(*i, label=label) for i in items) +
            f'</div><img border="0" width="1" height="1" src="{html.escape(px)}" alt="" class="px"><!--/pr:{key}-->')

def aside(key, title, lead, items, label='楽天市場'):
    return (f'<!--pr:{key}--><aside class="pr" aria-label="広告"><p class="pr-h"><span class="pr-tag">PR</span>{title}</p>'
            f'<p class="pr-t">{lead}</p>' + items_html(key + 'i', items, label).replace(f'<!--pr:{key}i-->', '').replace(f'<!--/pr:{key}i-->', '') +
            f'</aside><!--/pr:{key}-->')

def clean(s):
    return re.sub(r'\s*<!--pr:(\w+)-->.*?<!--/pr:\1-->', '', s, flags=re.S)

FURU = [
  ('f016918-betsukai:10003150', '北海道別海町　ホタテ（訳あり・不揃い）', '大きさがそろっていない分、量が多めの返礼品'),
  ('f152277-tainai:10000168', '新潟県胎内市　新潟県産コシヒカリ（無洗米）', '量と、定期便にするかを選べるお米'),
  ('f222101-fuji:10000384', '静岡県富士市　トイレットペーパー ダブル', '毎日使う日用品。ロール数を選べます'),
  ('f402052-iizuka:10000315', '福岡県飯塚市　鉄板焼ハンバーグ デミソース', '温めるだけで食べられる冷凍のハンバーグ'),
  ('f016918-betsukai:10000337', '北海道別海町　いくら醤油漬け', '内容量を選べるいくら'),
  ('f272132-izumisano:10009508', '大阪府泉佐野市　ソフトパックティッシュ', '箱なしでかさばらないティッシュ'),
  ('f434035-ozu:10000221', '熊本県大津町　豚肉 切り落とし（小分け）', '小分けで冷凍できて、年末年始の作り置きに使いやすい'),
  ('f272132-izumisano:10003733', '大阪府泉佐野市　国産牛 切り落とし', '量と届く月を選べる牛肉。すき焼きや牛丼に'),
  ('f182028-tsuruga:10000421', '福井県敦賀市　生ずわいがに（カット済み）', 'カット済みなので、年末の鍋にそのまま入れられます'),
  ('f303810-mihama:10000544', '和歌山県美浜町　有田みかん（家庭用）', 'こたつで食べる冬の定番。サイズと量を選べます'),
  ('f122190-ichihara:10000151', '千葉県市原市　ナノックスワン（洗濯洗剤）', '本体と詰め替えのセットを選べる洗濯洗剤'),
  ('f202142-chino:10000630', '長野県茅野市　信州そば（つゆ付き）', '年越しそばに。12月に届くように発送されます'),
]
BOOKS = [
  ('book:22084833', 'いちばんわかりやすい確定申告の書き方（令和9年3月15日締切分）', '2026年分の確定申告に対応した版'),
]
BOOK_LEAD = '会計ソフトを使わずに自分で申告書を書くなら、その年の分に合わせた本が1冊あると安心です。2026年分（2027年3月15日締切）に対応した版です。'

# 「年末に選びやすい返礼品」の一覧（id, 名前, 種類, 色のクラス, ひとこと）
PICKS = [
  ('f152277-tainai:10000168', '新潟県胎内市　新潟県産コシヒカリ（無洗米）', '常温', 'c-rice', '量と定期便を選べます。常温で置けるので、受け取りの日を気にしなくていいお米です'),
  ('f016918-betsukai:10003150', '北海道別海町　ホタテ（訳あり・不揃い）', '冷凍', 'c-hotate', '大きさがそろっていない分、量が多めです。冷凍庫の空きを先に確認してください'),
  ('f222101-fuji:10000384', '静岡県富士市　トイレットペーパー ダブル', '日用品', 'c-paper', 'どうせ買う日用品なので、選ぶのに迷いません。かさばるので置き場所だけ確保を'),
  ('f016918-betsukai:10000337', '北海道別海町　いくら醤油漬け', '冷凍', 'c-ikura', 'お正月に食べたいなら、商品ページで発送の時期を確認してから'),
  ('f272132-izumisano:10009508', '大阪府泉佐野市　ソフトパックティッシュ', '日用品', 'c-tissue', '箱なしで、しまう場所をとらないティッシュです'),
  ('f402052-iizuka:10000315', '福岡県飯塚市　鉄板焼ハンバーグ デミソース', '冷凍', 'c-hamb', '温めるだけで食べられるので、忙しい年末年始に助かります'),
]

def furusato():
    f = os.path.join(PUB, 'furusato/index.html'); s = clean(open(f, encoding='utf-8').read())
    anchor = '<p class="pr-l"><a href="https://rpx.a8.net'
    i = s.index('<aside class="pr"'); j = s.index(anchor, i)
    s = s[:j] + items_html('furu', FURU, '寄付額') + '\n    ' + s[j:]
    # 楽天ふるさと納税のトップへのリンク（ページにあるものをそのまま使う。計測用の画像は1つだけにする）
    m = re.search(r'<p class="pr-l">(<a href="https://rpx\.a8\.net[^"]*" rel="nofollow sponsored">)[^<]*</a>', s)
    a = m.group(1)
    # 記事上部：締切までの日数と、楽天ふるさと納税へのリンク
    top = ('<!--pr:furutop--><aside class="dl-band" id="dlBand" aria-label="広告">'
           '<p class="dl-t"><span class="pr-tag">PR</span>2026年分の寄付は<b>12月31日 23:59</b>の決済まで<span class="dl-days" id="dlDays">あと何日</span></p>'
           f'<p class="dl-l">{a}楽天ふるさと納税で返礼品を見る</a><a class="dl-sub" href="#nenmatsu">年末の注意点を先に読む</a></p>'
           '</aside><!--/pr:furutop-->')
    s = s.replace('<!--slot:furutop-->', '<!--slot:furutop-->' + top, 1)
    # 記事末尾：返礼品の一覧と、楽天ふるさと納税へのリンク
    li = ''.join(
        f'<li class="pk {c}"><img class="pk-img" src="{html.escape(ITEMS[i]["img"].replace("_ex=64x64", "_ex=128x128"))}" width="80" height="80" alt="" loading="lazy"><span class="pk-tag">{tag}</span><a href="{html.escape(ITEMS[i]["url"])}" rel="nofollow sponsored noopener" target="_blank">{name}</a>'
        f'<span class="pk-amt">寄付額 {yen(ITEMS[i]["price"])}<small>（{jdate(ITEMS[i]["at"])}時点）</small></span><span class="pk-note">{note}</span></li>'
        for i, name, tag, c, note in PICKS)
    px = ITEMS[PICKS[0][0]]['px']
    pick = (f'<!--pr:furupick--><ul class="pk-ls">{li}</ul><img border="0" width="1" height="1" src="{html.escape(px)}" alt="" class="px">'
            f'<p class="pr-l pk-cta">{a}ほかの返礼品も楽天ふるさと納税で探す</a></p><!--/pr:furupick-->')
    s = s.replace('<!--slot:furupick-->', '<!--slot:furupick-->' + pick, 1)
    open(f, 'w', encoding='utf-8').write(s); print('furusato', len(FURU), len(PICKS))

def nencho():
    f = os.path.join(PUB, 'nencho/index.html'); s = clean(open(f, encoding='utf-8').read())
    b = aside('nencho', 'ふるさと納税をするなら12月31日まで',
              '年末調整のあとでも、2026年分のふるさと納税は12月31日まで間に合います。上限額の目安は<a href="/furusato/">ふるさと納税の上限額シミュレーター</a>で計算できます。',
              FURU[:3], '寄付額')
    anchor = '<section class="explain">'
    assert anchor in s
    s = s.replace(anchor, b + '\n\n  ' + anchor, 1)
    open(f, 'w', encoding='utf-8').write(s); print('nencho')

def books(path, indent):
    f = os.path.join(PUB, path); s = clean(open(f, encoding='utf-8').read())
    i = s.index('<aside class="pr"'); j = s.index('</aside>', i) + len('</aside>')
    b = aside('books', '自分で申告書を書くなら', BOOK_LEAD, BOOKS)
    s = s[:j] + '\n\n' + indent + b + s[j:]
    open(f, 'w', encoding='utf-8').write(s); print(path)

def furusato_kiji():
    """解説記事にも、ふるさと納税ページと同じ楽天のカードとリンクを置く。リンクのコードはページ側のものをそのまま使う"""
    src = open(os.path.join(PUB, 'furusato/index.html'), encoding='utf-8').read()
    m = re.search(r'<p class="pr-l">.*?</p>', src, re.S)
    assert m, 'furusato page link not found'
    for path, key, anchor in [('kiji/furusato-nenshu-ikura/index.html', 'furuki', '<div class="kcta"><p>自分の年収'),
                              ('kiji/furusato-onestop/index.html', 'furuos', '<div class="kcta"><p>寄付できる上限額'),
                              ('kiji/furusato-jougen-hayamihyo/index.html', 'furuhy', '<div class="kcta"><p>自分の年収・家族構成・副業'),
                              ('kiji/furusato-part-fuyounai/index.html', 'furupt', '<div class="kcta"><p>自分の年収と家族構成から、上限額'),
                              ('kiji/nencho-2026-toshu-betsu/index.html', 'furunc', '<div class="kcta"><p>年収と家族構成を入れると、自分の減税額'),
                              ('kiji/nencho-2026-kazoku-betsu/index.html', 'furunk', '<div class="kcta"><p>年収と家族構成を入れると、自分の減税額'),
                              ('kiji/furusato-nenshu-300man/index.html', 'furu3', '<div class="kcta"><p>自分の年収・家族構成・副業・iDeCoを入れて'),
                              ('kiji/furusato-nenshu-400man/index.html', 'furu4', '<div class="kcta"><p>自分の年収・家族構成・副業・iDeCoを入れて'),
                              ('kiji/furusato-nenshu-500man/index.html', 'furu5', '<div class="kcta"><p>自分の年収・家族構成・副業・iDeCoを入れて'),
                              ('kiji/furusato-nenshu-200man/index.html', 'furu200', '<div class="kcta"><p>自分の年収・家族構成・副業・iDeCoを入れて'),
                              ('kiji/furusato-nenshu-250man/index.html', 'furu250', '<div class="kcta"><p>自分の年収・家族構成・副業・iDeCoを入れて'),
                              ('kiji/furusato-nenshu-600man/index.html', 'furu600', '<div class="kcta"><p>自分の年収・家族構成・副業・iDeCoを入れて'),
                              ('kiji/furusato-nenshu-700man/index.html', 'furu700', '<div class="kcta"><p>自分の年収・家族構成・副業・iDeCoを入れて'),
                              ('kiji/furusato-nenshu-800man/index.html', 'furu800', '<div class="kcta"><p>自分の年収・家族構成・副業・iDeCoを入れて'),
                              ('kiji/furusato-nenshu-1000man/index.html', 'furu1000', '<div class="kcta"><p>自分の年収・家族構成・副業・iDeCoを入れて'),
                              ('kiji/furusato-koujo-hanei-jiki/index.html', 'furukj', '<div class="kcta"><p>寄付できる上限額'),
                              ('kiji/furusato-henreihin-mokuhyo/index.html', 'furuhr', '<div class="kcta"><p>自分の上限額は、年収と家族構成から'),
                              ('kiji/furusato-nenmatsu-kigen/index.html', 'furudl', '<div class="kcta"><p>寄付できる上限額は、年収と家族構成から計算できます。冬'),
                              ('kiji/furusato-gaikokuseki/index.html', 'furugk', '<div class="kcta"><p>ふるさと納税の上限額は、日本人と同じ計算')]:
        f = os.path.join(PUB, path); s = clean(open(f, encoding='utf-8').read())
        b = aside(key, 'ふるさと納税をするなら12月31日まで' if key in ('furunc', 'furunk') else '上限額がわかったら、寄付先を選ぶ',
                  '2026年分の寄付は12月31日までです。年末は申し込みが集中するので、早めに決めてください。楽天ふるさと納税なら、楽天市場と同じ感覚で返礼品を探せます。',
                  FURU[:3], '寄付額')
        b = b.replace(f'</aside><!--/pr:{key}-->', '\n    ' + m.group(0) + f'\n  </aside><!--/pr:{key}-->')
        assert anchor in s, path
        s = s.replace(anchor, b + '\n\n    ' + anchor, 1)
        open(f, 'w', encoding='utf-8').write(s); print(path)

if __name__ == '__main__':
    import sys
    if sys.argv[1:] == ['furusato']:
        furusato(); sys.exit()
    furusato(); nencho(); furusato_kiji()
    books('fukugyo/index.html', '  ')
    books('kiji/fukugyo-keihi/index.html', '    ')
