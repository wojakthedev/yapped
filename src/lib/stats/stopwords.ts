// Stopword lists for the word cloud. Kept small and pragmatic: the goal is to
// surface words that say something about the person, not to be linguistically complete.

const EN = `a about above after again against all am an and any are aren't as at be because been before
being below between both but by can can't cannot could couldn't did didn't do does doesn't doing don't down
during each few for from further get gets got had hadn't has hasn't have haven't having he he'd he'll he's her
here here's hers herself him himself his how how's i i'd i'll i'm i've if in into is isn't it it's its itself
just let's me more most mustn't my myself no nor not now of off on once only or other ought our ours ourselves
out over own same shan't she she'd she'll she's should shouldn't so some such than that that's the their
theirs them themselves then there there's these they they'd they'll they're they've this those through to
too under until up very was wasn't we we'd we'll we're we've were weren't what what's when when's where
where's which while who who's whom why why's will with won't would wouldn't you you'd you'll you're you've
your yours yourself yourselves also really still even much many one two three new like know think go going
make made want need way thing things yeah yes ok okay oh lol lmao im ive dont doesnt didnt cant wont youre
thats theres whats gonna gotta wanna got via amp rt today tomorrow yesterday day days time year years
every something anything everything nothing someone anyone everyone people would could should may might
must shall see say said says back well good great right left first last next us let lets here there
another around always never ever already yet though although since without within upon onto per vs etc
done dm dms pls plz thx thanks thank u ur r n tbh imo imho idk btw fr ngl rn https http www com co`;

// Roman Urdu / Hinglish function words.
const ROMAN_UR = `hai hain ho hun hoon tha thi the thay ka ki ke ko se mein me main mai mujhe mujh hum ham tum
tu aap ap wo woh ye yeh is us un in ek aik bhi hi to tou na nahi nahin nai ni kya kia kyu kyun kyon kab
jab tab ab abhi phir fir koi kuch kuchh sab bohat bahut bht bohot zyada ziada kam acha achha accha theek
thik haan han jee ji bhai yaar yar bro sir apna apni apne mera meri mere tera teri tere hamara tumhara
unka unki unke iska iski iske uska uski uske raha rahi rahe rha rhi rhe gaya gayi gaye gya gyi kar kr
karo krna karna karta karti karte kiya kia hota hoti hote hona ho gaya wala wali wale waly sath saath
liye liya lia diya dia de do dena lena le lo par pe pr aur or ya agar magar lekin kyunke kyunki jo jis
jaise jese waise wese idhar udhar yahan wahan yahin kahan kaha kehna bas sirf chal chalo dekh dekho
`;

// Urdu (Arabic script).
const UR = `اور کے کی کا کو سے میں ہے ہیں تھا تھی تھے ہو ہوں یہ وہ اس ان ایک بھی ہی تو نہ نہیں کیا کیوں
جب تب اب پھر کوئی کچھ سب بہت پر کہ جو جس اپنا اپنی اپنے میرا میری میرے ہم تم آپ لیے دیا گیا گئی گئے
رہا رہی رہے کر کرنا کرتے کرتی ساتھ لیکن مگر یا اگر والا والی والے یہاں وہاں کہاں`;

// Hindi (Devanagari).
const HI = `और के की का को से में है हैं था थी थे हो हूँ हूं यह ये वह वो इस उस इन उन एक भी ही तो न नहीं क्या
क्यों जब तब अब फिर कोई कुछ सब बहुत पर कि जो जिस अपना अपनी अपने मेरा मेरी मेरे हम तुम आप लिए दिया
गया गई गए रहा रही रहे कर करना करते करती साथ लेकिन मगर या अगर वाला वाली वाले यहाँ वहाँ कहाँ`;

export const STOPWORDS: ReadonlySet<string> = new Set(
  [EN, ROMAN_UR, UR, HI]
    .join(" ")
    .split(/\s+/)
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean),
);

export function isStopword(word: string): boolean {
  return STOPWORDS.has(word.toLowerCase());
}
