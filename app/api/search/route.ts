import { requireAppAccess } from '@/lib/access';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const denied = requireAppAccess(request);
  if (denied) return denied;
  const query = request.nextUrl.searchParams.get('q')?.trim();
  if (!query || query.length < 2) return NextResponse.json({ error: 'Digite o que deseja pesquisar.' }, { status: 400 });
  if (query.length > 180) return NextResponse.json({ error: 'Pesquisa muito longa.' }, { status: 400 });

  try {
    // Ferramenta pública de clima: Open-Meteo não exige chave para uso não comercial.
    if (/\b(tempo|clima|temperatura|previs[aã]o)\b/i.test(query)) {
      const placeMatch = query.match(/\b(?:em|no|na|de|do|da)\s+(.+)$/i);
      const place = placeMatch?.[1]?.replace(/[?!.,]+$/g, '').trim();
      if (!place) {
        return NextResponse.json({ results: [{ title: 'Clima', extract: 'Para consultar o clima, escreva a cidade, por exemplo: tempo agora em Itumbiara, GO.', url: 'https://open-meteo.com/' }] });
      }
      const geoUrl = new URL('https://geocoding-api.open-meteo.com/v1/search');
      geoUrl.searchParams.set('name', place);
      geoUrl.searchParams.set('count', '1');
      geoUrl.searchParams.set('language', 'pt');
      geoUrl.searchParams.set('format', 'json');
      const geoResponse = await fetch(geoUrl, { next: { revalidate: 1800 } });
      if (!geoResponse.ok) throw new Error('Não consegui localizar essa cidade.');
      const geoData = await geoResponse.json();
      const location = geoData?.results?.[0];
      if (!location) return NextResponse.json({ results: [{ title: 'Local não encontrado', extract: `Não encontrei a cidade "${place}". Tente incluir o estado ou país.`, url: 'https://open-meteo.com/' }] });
      const weatherUrl = new URL('https://api.open-meteo.com/v1/forecast');
      weatherUrl.searchParams.set('latitude', String(location.latitude));
      weatherUrl.searchParams.set('longitude', String(location.longitude));
      weatherUrl.searchParams.set('current', 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m');
      weatherUrl.searchParams.set('timezone', 'auto');
      const weatherResponse = await fetch(weatherUrl, { next: { revalidate: 600 } });
      if (!weatherResponse.ok) throw new Error('O serviço de clima não respondeu.');
      const weatherData = await weatherResponse.json();
      const current = weatherData.current;
      const weatherNames: Record<number, string> = { 0: 'céu limpo', 1: 'predominantemente limpo', 2: 'parcialmente nublado', 3: 'nublado', 45: 'neblina', 48: 'neblina com deposição de gelo', 51: 'garoa fraca', 53: 'garoa moderada', 55: 'garoa intensa', 61: 'chuva fraca', 63: 'chuva moderada', 65: 'chuva forte', 71: 'neve fraca', 73: 'neve moderada', 75: 'neve forte', 80: 'pancadas fracas', 81: 'pancadas moderadas', 82: 'pancadas fortes', 95: 'trovoadas' };
      const summary = `Agora em ${location.name}, ${location.admin1 || location.country || ''}: ${current.temperature_2m} °C, ${weatherNames[current.weather_code] || 'condição não detalhada'}, sensação de ${current.apparent_temperature} °C, umidade de ${current.relative_humidity_2m}%, vento de ${current.wind_speed_10m} km/h. Horário local informado pela API: ${current.time}.`;
      return NextResponse.json({ results: [{ title: `Clima atual: ${location.name}`, extract: summary, url: 'https://open-meteo.com/' }] });
    }

    // Cotação cambial de referência, sem chave, via Frankfurter.
    if (/\b(cota[cç][aã]o|c[aâ]mbio|converter|convers[aã]o|d[oó]lar|euro)\b/i.test(query)) {
      const match = query.match(/(\d+(?:[.,]\d+)?)?\s*(USD|EUR|GBP|BRL)\s*(?:para|em|to)?\s*(USD|EUR|GBP|BRL)?/i);
      const from = (match?.[2] || 'USD').toUpperCase();
      const to = (match?.[3] || (from === 'BRL' ? 'USD' : 'BRL')).toUpperCase();
      const amount = Number((match?.[1] || '1').replace(',', '.'));
      const fxUrl = new URL(`https://api.frankfurter.dev/v2/rate/${from.toLowerCase()}/${to.toLowerCase()}`);
      const fxResponse = await fetch(fxUrl, { next: { revalidate: 3600 } });
      if (!fxResponse.ok) throw new Error('Não consegui consultar a cotação agora.');
      const fxData = await fxResponse.json();
      const rate = fxData?.rate;
      if (typeof rate !== 'number') throw new Error('A moeda solicitada não está disponível.');
      return NextResponse.json({ results: [{ title: `Câmbio ${from} → ${to}`, extract: `${amount} ${from} equivale a aproximadamente ${(amount * rate).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} ${to}, usando a taxa de referência ${rate} publicada em ${fxData.date}. Isso não inclui tarifas, spread ou IOF de instituições financeiras.`, url: 'https://www.frankfurter.app/' }] });
    }

    const url = new URL('https://pt.wikipedia.org/w/api.php');
    url.searchParams.set('action', 'query');
    url.searchParams.set('generator', 'search');
    url.searchParams.set('gsrsearch', query);
    url.searchParams.set('gsrlimit', '5');
    url.searchParams.set('prop', 'extracts');
    url.searchParams.set('exintro', '1');
    url.searchParams.set('explaintext', '1');
    url.searchParams.set('format', 'json');
    url.searchParams.set('origin', '*');

    const response = await fetch(url, { headers: { 'User-Agent': 'ArabioAI/1.0 (personal chatbot)' }, next: { revalidate: 300 } });
    if (!response.ok) throw new Error('A Wikipédia não respondeu à pesquisa.');
    const data = await response.json();
    const pages = Object.values(data?.query?.pages ?? {}) as Array<{ title: string; extract?: string; pageid: number }>;
    const results = pages.map((page) => ({
      title: page.title,
      extract: (page.extract || '').slice(0, 1600),
      url: `https://pt.wikipedia.org/?curid=${page.pageid}`,
    })).filter((item) => item.extract);

    return NextResponse.json({ results });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Falha na pesquisa.' }, { status: 502 });
  }
}
