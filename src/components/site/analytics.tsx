import Script from 'next/script';

/** Ids are checked before they are placed in a script. */
export function Analytics({ ga, pixel }: { ga?: string; pixel?: string }) {
  const g = /^[A-Z0-9-]{4,30}$/i.test(ga ?? '') ? ga : null;
  const p = /^\d{5,30}$/.test(pixel ?? '') ? pixel : null;
  return (
    <>
      {g && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${g}`} strategy="lazyOnload" />
          <Script id="ga" strategy="lazyOnload">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${g}');`}</Script>
        </>
      )}
      {p && <Script id="pixel" strategy="lazyOnload">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${p}');fbq('track','PageView');`}</Script>}
    </>
  );
}
