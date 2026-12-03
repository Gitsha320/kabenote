// 古いアドレス（pages.dev）と www 付きから、https://kabenote.com へ転送する
const FROM = ['kabenote.pages.dev', 'www.kabenote.com'];
export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (FROM.includes(url.hostname)) {
    url.hostname = 'kabenote.com';
    url.protocol = 'https:';
    url.port = '';
    return Response.redirect(url.toString(), 301);
  }
  return next();
}
