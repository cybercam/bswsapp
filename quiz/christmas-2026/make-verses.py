# Builds public/memory.json. Every Telugu line is checked letter for letter against the Telugu Bible pages of this
# repository. Four cards change only their last syllables, listed in `ends`.
import re,json,html
rows='''
Isaiah 60:1|యెషయా 60:1|నీకు వెలుగు వచ్చియున్నది, లెమ్ము, తేజరిల్లుము|Arise, shine; for your light is come|వెలుగు,వర్తమానము,వర్షము|light,news,rain
Isaiah 9:2|యెషయా 9:2|చీకటిలో నడుచు జనులు గొప్ప వెలుగును చూచుచున్నారు|The people who walked in darkness have seen a great light|చీకటిలో,అరణ్యములో,పట్టణములో|in darkness,in the wilderness,in the city
Isaiah 9:6|యెషయా 9:6|మనకు శిశువు పుట్టెను మనకు కుమారుడు అనుగ్రహింపబడెను|to us a child is born, to us a son is given|కుమారుడు,సేవకుడు,కాపరి|son,servant,shepherd
Isaiah 11:1|యెషయా 11:1|యెష్షయి మొద్దునుండి చిగురు పుట్టును|There shall come forth a shoot out of the stock of Jesse|చిగురు,నది,నక్షత్రము|shoot,river,star
Micah 5:2|మీకా 5:2|నాకొరకు ఇశ్రాయేలీయులను ఏలబోవువాడు నీలోనుండి వచ్చును|Out of you one will come forth to me that is to be ruler in Israel|ఏలబోవువాడు,మరచిపోవువాడు,విడిచిపోవువాడు|he who will rule,he who will forget,he who will leave
Luke 1:30|లూకా 1:30|మరియా, భయపడకుము; దేవునివలన నీవు కృపపొందితివి|Don't be afraid, Mary, for you have found favor with God|భయపడకుము,దుఃఖపడకుము,మాటలాడకుము|do not be afraid,do not grieve,do not speak
Luke 1:31|లూకా 1:31|కుమారుని కని ఆయనకు యేసు అను పేరు పెట్టుదువు|bring forth a son, and will call his name 'Jesus.'|యేసు,యోహాను,దావీదు|Jesus,John,David
Luke 1:33|లూకా 1:33|ఆయన రాజ్యము అంతములేనిదై యుండును|There will be no end to his kingdom|రాజ్యము,ప్రయాణము,పట్టణము|kingdom,journey,city
Luke 1:37|లూకా 1:37|దేవుడు చెప్పిన యేమాటయైనను నిరర్థకము కానేరదు|For everything spoken by God is possible|నిరర్థకము,రహస్యము,ఆలస్యము|in vain,secret,late
Luke 1:46|లూకా 1:46|నా ప్రాణము ప్రభువును ఘనపరచుచున్నది|My soul magnifies the Lord|ప్రాణము,కుటుంబము,పట్టణము|soul,family,city
Luke 2:10|లూకా 2:10|మహా సంతోషకరమైన సువర్తమానము నేను మీకు తెలియజేయుచున్నాను|I bring you good news of great joy|సువర్తమానము,స్వప్నము,గీతము|good news,dream,song
Luke 2:11|లూకా 2:11|దావీదు పట్టణమందు నేడు రక్షకుడు మీ కొరకు పుట్టియున్నాడు|there is born to you, this day, in the city of David, a Savior|రక్షకుడు,న్యాయాధిపతి,యాజకుడు|Savior,judge,priest
Luke 2:14|లూకా 2:14|సర్వోన్నతమైన స్థలములలో దేవునికి మహిమయు ఆయనకిష్టులైన మనుష్యులకు భూమిమీద సమాధానమును కలుగునుగాక|Glory to God in the highest, On earth peace, good will toward men|సమాధానమును,వర్షమును,ధనమును|peace,rain,wealth
Luke 2:16|లూకా 2:16|మరియను యోసేపును తొట్టిలో పండుకొనియున్న శిశువును చూచిరి|found both Mary and Joseph, and the baby was lying in the feeding trough|తొట్టిలో,ఓడలో,పొలములో|in the manger,in the ship,in the field
Luke 2:19|లూకా 2:19|మరియ ఆ మాటలన్నియు తన హృదయములో తలపోసికొనుచు భద్రము చేసికొనెను|Mary kept all these sayings, pondering them in her heart|హృదయములో,గ్రంథములో,గృహములో|in her heart,in a book,in her house
Matthew 1:21|మత్తయి 1:21|తన ప్రజలను వారి పాపములనుండి ఆయనే రక్షించును|it is he who shall save his people from their sins|పాపములనుండి,ప్రయాణములనుండి,పట్టణములనుండి|from their sins,from their journeys,from their cities
Matthew 1:22|మత్తయి 1:22-23|కన్యక గర్భవతియై కుమారుని కనును ఆయనకు ఇమ్మానుయేలను పేరు పెట్టుదురు|the virgin shall be with child, And shall bring forth a son. They shall call his name Immanuel|ఇమ్మానుయేలను,అబ్రాహామను,సమూయేలను|Immanuel,Abraham,Samuel
Matthew 2:2|మత్తయి 2:2|మేము ఆయన నక్షత్రము చూచి, ఆయనను పూజింప వచ్చితిమి|we saw his star in the east, and have come to worship him|పూజింప,ప్రశ్నింప,పిలువ|to worship,to question,to call
Matthew 2:11|మత్తయి 2:11|బంగారమును సాంబ్రాణిని బోళమును కానుకలుగా ఆయనకు సమర్పించిరి|they offered to him gifts: gold, frankincense, and myrrh|బంగారమును,వస్త్రమును,ద్రాక్షారసమును|gold,clothing,wine
Luke 2:52|లూకా 2:52|యేసు జ్ఞానమందును, వయస్సునందును, దేవుని దయయందును, మనుష్యుల దయయందును వర్ధిల్లుచుండెను|Jesus increased in wisdom and stature, and in favor with God and men|జ్ఞానమందును,ధనమందును,బలమందును|in wisdom,in wealth,in strength
John 1:1|యోహాను 1:1|ఆదియందు వాక్యముండెను, వాక్యము దేవునియొద్ద ఉండెను, వాక్యము దేవుడై యుండెను|In the beginning was the Word, and the Word was with God, and the Word was God|ఆదియందు,అంత్యమందు,రాత్రియందు|in the beginning,at the end,in the night
John 1:4|యోహాను 1:4|ఆయనలో జీవముండెను; ఆ జీవము మనుష్యులకు వెలుగైయుండెను|In him was life, and the life was the light of men|వెలుగైయుండెను,రాజైయుండెను,దూరమైయుండెను|was the light,was a king,was far away
John 1:5|యోహాను 1:5|ఆ వెలుగు చీకటిలో ప్రకాశించుచున్నది|The light shines in the darkness|వెలుగు,నక్షత్రము,దీపము|light,star,lamp
John 1:14|యోహాను 1:14|ఆ వాక్యము శరీరధారియై, కృపాసత్యసంపూర్ణుడుగా మనమధ్య నివసించెను|The Word became flesh, and lived among us … full of grace and truth|మనమధ్య,దూతలమధ్య,రాజులమధ్య|among us,among angels,among kings
John 1:17|యోహాను 1:17|కృపయు సత్యమును యేసు క్రీస్తుద్వారా కలిగెను|Grace and truth came through Jesus Christ|కృపయు,ధనమును,బలమును|grace,wealth,strength
John 1:29|యోహాను 1:29|ఇదిగో లోకపాపమును మోసికొనిపోవు దేవుని గొఱ్ఱెపిల్ల|Behold, the Lamb of God, who takes away the sin of the world|గొఱ్ఱెపిల్ల,దూత,ప్రవక్త|Lamb,angel,prophet
John 14:6|యోహాను 14:6|నేనే మార్గమును, సత్యమును, జీవమును|I am the way, the truth, and the life|సత్యమును,సంతోషమును,సమాధానమును|truth,joy,peace
Luke 19:10|లూకా 19:10|నశించినదానిని వెదకి రక్షించుటకు మనుష్యకుమారుడు వచ్చెను|the Son of Man came to seek and to save that which was lost|నశించినదానిని,సంపాదించినదానిని,విత్తినదానిని|that which was lost,that which was earned,that which was sown
1 John 4:19|1 యోహాను 4:19|ఆయనే మొదట మనలను ప్రేమించెను గనుక మనము ప్రేమించుచున్నాము|We love Him, because he first loved us|ప్రేమించెను,ప్రశ్నించెను,పరీక్షించెను|loved,questioned,tested
2 Corinthians 9:15|2 కొరింథీ 9:15|చెప్ప శక్యము కాని ఆయన వరమునుగూర్చి దేవునికి స్తోత్రము|thanks be to God for his unspeakable gift|వరమునుగూర్చి,ధనమునుగూర్చి,ప్రయాణమునుగూర్చి|gift,wealth,journey
'''.strip().split('\n')
topics=[('వాగ్దానం','The promise'),('దూత మాటలు','The angel’s words'),('బేత్లెహేము రాత్రి','Bethlehem night'),('పేరు, నక్షత్రం','The name and the star'),('వాక్యము','The Word'),('ఎందుకు వచ్చెను?','Why he came')]
# The Bible joins these last words to "...అని చెప్పెను" ("that ... , he said"); the card ends the sentence instead.
ends={'Luke 1:33':('యుండును','యుండునని'),'Luke 1:37':('కానేరదు','కానేరదని'),'Matthew 2:2':('వచ్చితిమి','వచ్చితిమని'),'Luke 19:10':('వచ్చెను','వచ్చెనని')}
letters=lambda s:re.sub('[^\u0c00-\u0c7f]','',s)
latin=lambda s:re.sub('[^a-z]','',s.lower())
def page(lang,ref):
    book,c,n=re.match(r'(.+) (\d+):(\d+)',ref).groups()
    p=open(f"../../bible/{lang}/{book.lower().replace(' ','-')}/{c}/index.html",encoding='utf8').read()
    v=dict(re.findall(r'<span class="v-num">(\d+)</span>\s*<span class="v-txt">([^<]+)</span>',p));return html.unescape(v[n]),html.unescape(v.get(str(int(n)+1),''))
accept=json.load(open('accept.json',encoding='utf8')) # other English wordings viewers may type; judged, never shown
out=[]
for i,r in enumerate(rows):
    ref,te_ref,te,en,gap,gloss=r.split('|')
    src,_=page('telugu',ref);full=letters(src)
    want=te
    if ref in ends:
        a,b=ends[ref];assert te.endswith(a),ref;want=te[:-len(a)]+b
    assert letters(want) in full,(ref,want,src)
    e,nxt=page('web',ref)
    for part in en.split('…'):assert latin(part) in latin(e+nxt),(ref,part,e)
    g=gap.split(',');gl=gloss.split(',');w=te.split()
    at=[k for k,x in enumerate(w) if letters(x)==g[0]];assert at and len(set(g))==3 and len(gl)==3,(ref,g[0],w)
    out.append(dict(ref='Matthew 1:22-23' if ref=='Matthew 1:22' else ref,teRef=te_ref,part=letters(te)!=full,topic=i//5,te=te,en=en,accept=accept['Matthew 1:22-23' if ref=='Matthew 1:22' else ref],gap=dict(w=at[0],te=g,en=gl)))
assert len(out)==30
json.dump(dict(topics=[dict(te=a,en=b) for a,b in topics],verses=out),open('public/memory.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
print('30 verses match the Bible text;',max(len(v['te'].split()) for v in out),'words at most')
