#!/usr/bin/env python3
"""Gera regiao-dados.js: as ruas em volta dos prédios e o caminho a pé entre as entradas.

Uso:  python gerar_regiao.py            baixa do OpenStreetMap
      python gerar_regiao.py dados.json usa uma resposta já baixada da Overpass

Quando mudar: se a entrada de um prédio for em outra rua (campo "rua"), se um prédio mudar de lugar
ou se as ruas mudarem no OpenStreetMap. Depois de gerar, suba a versão do cache em sw.js.
Dados © colaboradores do OpenStreetMap, licença ODbL: o crédito na tela é obrigatório.
"""
import heapq
import json
import math
import sys
import urllib.parse
import urllib.request
from pathlib import Path

# prédio -> centro, rua da entrada e contorno no OpenStreetMap (None = sem contorno: vira só um marcador)
LUGARES = {
    "shopping": {"lat": -16.66181, "lng": -49.25506, "rua": "Rua 67-A", "osm": 730232296},
}
# pontos conhecidos que ajudam a se localizar: id no OpenStreetMap -> nome curto
REFERENCIAS = {1356928550: "Planetário", 993337262: "Terminal Paulo Garcia", 725347203: "Capela São José"}
CAIXA = (-16.6660, -49.2620, -16.6575, -49.2515)  # sul, oeste, norte, leste
LAT0, LNG0 = -16.6620, -49.2560                    # origem: x cresce para leste e y para sul, em metros

CORRIGE = {"Rua 67 A": "Rua 67-A", "Avenida Goías": "Avenida Goiás",
           "Rua Duzento e Vinte e Sete": "Rua 227", "Rua Sessenta e Dois": "Rua 62"}
LARGURA = {"primary": 13, "secondary": 11, "tertiary": 10, "primary_link": 8, "residential": 8, "living_street": 6}
KM = 111320
KX = KM * math.cos(math.radians(LAT0))


def xy(lat, lng):
    return ((lng - LNG0) * KX, -(lat - LAT0) * KM)


def baixar():
    caixa = ",".join(map(str, CAIXA))
    q = f'[out:json][timeout:60];(way[highway]({caixa});way[building]({caixa});way[waterway]({caixa});way[leisure=park]({caixa}););out geom;'
    r = urllib.request.Request("https://overpass-api.de/api/interpreter", urllib.parse.urlencode({"data": q}).encode(), {"User-Agent": "gerar-regiao/1.0"})
    return json.load(urllib.request.urlopen(r, timeout=90))


def geom(e):
    return [xy(p["lat"], p["lon"]) for p in e["geometry"]]


def nome(e):
    n = e["tags"].get("name", "")
    return CORRIGE.get(n, n)


def curto(n):
    return n.replace("Avenida ", "Av. ").replace("Alameda ", "Al. ").replace("Professor ", "Prof. ").replace("Engenheiro ", "Eng. ").replace("Viaduto Teatróloga ", "Viaduto ")


def simplifica(p, tol=0.8):
    """Douglas-Peucker: tira pontos que não mudam o desenho."""
    if len(p) < 3:
        return p
    a, b = p[0], p[-1]
    L = math.dist(a, b)
    d = [abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / L if L else math.dist(a, q) for q in p[1:-1]]
    m = max(d)
    if m < tol:
        return [a, b]
    i = d.index(m) + 1
    return simplifica(p[: i + 1], tol)[:-1] + simplifica(p[i:], tol)


def emenda(linhas):
    """Junta os trechos de uma rua que se tocam nas pontas."""
    ls = [list(x) for x in linhas]
    mudou = True
    while mudou:
        mudou = False
        for i in range(len(ls)):
            for j in range(i + 1, len(ls)):
                for a, b in ((ls[i], ls[j]), (ls[i], ls[j][::-1]), (ls[i][::-1], ls[j]), (ls[i][::-1], ls[j][::-1])):
                    if math.dist(a[-1], b[0]) < 0.5:
                        ls[i] = a + b[1:]
                        del ls[j]
                        mudou = True
                        break
                if mudou:
                    break
            if mudou:
                break
    return ls


def comprimento(p):
    return sum(math.dist(a, b) for a, b in zip(p, p[1:]))


def ponto(p, d):
    for a, b in zip(p, p[1:]):
        L = math.dist(a, b)
        if d <= L and L:
            return (a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L)
        d -= L
    return p[-1]


def ancoras(p):
    """Lugares onde o nome cabe: ponto, ângulo e metros de rua quase reta em volta."""
    T, r = comprimento(p), []
    for k in range(max(1, int(T // 25))):
        d, melhor = 12.5 + 25 * k if T >= 25 else T / 2, None
        for meio in range(10, 131, 10):
            if d - meio < 0 or d + meio > T:
                break
            a, b = ponto(p, d - meio), ponto(p, d + meio)
            L = math.dist(a, b) or 1
            if any(abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / L > 3 for q in (ponto(p, d + meio * t / 5) for t in range(-4, 5))):
                break
            melhor = (a, b, meio * 2)
        if melhor:
            a, b, L = melhor
            ang = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
            ang = ang - 180 if ang > 90 else ang + 180 if ang <= -90 else ang
            r.append([round((a[0] + b[0]) / 2), round((a[1] + b[1]) / 2), round(ang), L])
    return r


def plano(p):
    return [round(v) for q in p for v in q]


def main():
    dados = json.loads(Path(sys.argv[1]).read_text("utf-8")) if len(sys.argv) > 1 else baixar()
    E = [e for e in dados["elements"] if e["type"] == "way" and e.get("geometry")]
    vias = [e for e in E if e["tags"].get("highway") in LARGURA]
    por_nome = {}
    for e in vias:
        por_nome.setdefault((nome(e), LARGURA[e["tags"]["highway"]]), []).append(geom(e))
    ruas, nomes = [], {}
    for (n, w), ls in por_nome.items():
        for p in emenda(ls):
            ruas.append([w, plano(simplifica(p))])
            if n:
                nomes.setdefault(n, [w, []])[1].extend(ancoras(p))
                nomes[n][0] = max(nomes[n][0], w)
    for e in E:
        if e["tags"].get("highway") == "service" and comprimento(geom(e)) > 40:
            ruas.append([4, plano(simplifica(geom(e)))])
    ruas.sort(key=lambda r: r[0])

    # malha para o caminho a pé: calçadas seguem as vias, nos dois sentidos
    malha = {}

    def liga(a, b, n):
        d = math.dist(a, b)
        malha.setdefault(a, []).append((b, d, n))
        malha.setdefault(b, []).append((a, d, n))

    for e in vias:
        g = geom(e)
        for a, b in zip(g, g[1:]):
            liga(a, b, nome(e))
    entrada = {}
    for k, l in LUGARES.items():
        p, melhor = xy(l["lat"], l["lng"]), None
        for e in vias:
            if nome(e) != l["rua"]:
                continue
            g = geom(e)
            for a, b in zip(g, g[1:]):
                dx, dy = b[0] - a[0], b[1] - a[1]
                t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / ((dx * dx + dy * dy) or 1)))
                q = (a[0] + t * dx, a[1] + t * dy)
                if melhor is None or math.dist(p, q) < melhor[0]:
                    melhor = (math.dist(p, q), q, a, b)
        if melhor is None:
            sys.exit(f"{k}: rua não encontrada: {l['rua']}")
        entrada[k] = melhor[1]
        liga(melhor[1], melhor[2], l["rua"])
        liga(melhor[1], melhor[3], l["rua"])

    def caminho(a, b):
        D, fila, veio = {a: 0}, [(0, a)], {}
        while fila:
            d, u = heapq.heappop(fila)
            if u == b:
                break
            if d > D[u]:
                continue
            for v, w, n in malha[u]:
                if d + w < D.get(v, math.inf):
                    D[v] = d + w
                    veio[v] = (u, n)
                    heapq.heappush(fila, (d + w, v))
        passos, u = [], b
        while u != a:
            v, n = veio[u]
            passos.append((v, u, n))
            u = v
        passos.reverse()
        trechos = []
        for p, q, n in passos:
            if trechos and trechos[-1][0] == n:
                trechos[-1][1].append(q)
            else:
                trechos.append([n, [p, q]])
        # travessia ou emenda curta não vira passo: junta ao trecho vizinho
        i = 0
        while i < len(trechos):
            if len(trechos) > 1 and (comprimento(trechos[i][1]) < 15 or not trechos[i][0]):
                if i:
                    trechos[i - 1][1] += trechos[i][1][1:]
                else:
                    trechos[1][1] = trechos[0][1] + trechos[1][1][1:]
                del trechos[i]
                i = 0
                continue
            if i and trechos[i][0] == trechos[i - 1][0]:
                trechos[i - 1][1] += trechos[i][1][1:]
                del trechos[i]
                i = 0
                continue
            i += 1
        saida = []
        for i, (n, p) in enumerate(trechos):
            vira = 0
            if i:
                o = trechos[i - 1][1]
                a0, b0 = ponto(o, max(0, comprimento(o) - 20)), o[-1]
                c0 = ponto(p, min(20, comprimento(p)))
                cr = (b0[0] - a0[0]) * (c0[1] - b0[1]) - (b0[1] - a0[1]) * (c0[0] - b0[0])
                ang = math.degrees(math.asin(max(-1, min(1, cr / ((math.dist(a0, b0) * math.dist(b0, c0)) or 1)))))
                vira = 0 if abs(ang) < 30 else 1 if cr > 0 else -1  # y cresce para baixo: positivo = direita
            saida.append([curto(n), round(comprimento(p)), vira, plano(simplifica(p))])
        return {"m": round(D[b]), "trechos": saida}

    por_id = {e["id"]: e for e in E}
    lugares = {}
    for k, l in LUGARES.items():
        c = xy(l["lat"], l["lng"])
        lugares[k] = {"x": round(c[0]), "y": round(c[1]), "ent": plano([entrada[k]]), "rua": curto(l["rua"])}
        if l["osm"]:
            f = geom(por_id[l["osm"]])
            lugares[k]["forma"] = plano(simplifica(f))
            lugares[k]["x"] = round((min(p[0] for p in f) + max(p[0] for p in f)) / 2)
            lugares[k]["y"] = round((min(p[1] for p in f) + max(p[1] for p in f)) / 2)
    nossos = {l["osm"] for l in LUGARES.values()}
    refs = []
    for i, n in REFERENCIAS.items():
        g = geom(por_id[i])[:-1]
        refs.append([n, round(sum(p[0] for p in g) / len(g)), round(sum(p[1] for p in g) / len(g))])
    out = {
        "lat0": LAT0, "lng0": LNG0,
        "ruas": ruas,
        "nomes": sorted(([curto(n), w, a] for n, (w, a) in nomes.items() if a), key=lambda r: (-r[1], r[0])),
        "predios": [plano(simplifica(geom(e))) for e in E if "building" in e["tags"] and e["id"] not in nossos],
        "verdes": [plano(simplifica(geom(e))) for e in E if e["tags"].get("leisure") == "park"],
        "agua": [plano(simplifica(geom(e))) for e in E if e["tags"].get("waterway")],
        "refs": refs, "lugares": lugares,
        "caminhos": {f"{a}>{b}": caminho(entrada[a], entrada[b]) for a in LUGARES for b in LUGARES if a != b},
    }
    txt = "/* Gerado por gerar_regiao.py. Ruas © colaboradores do OpenStreetMap (ODbL), openstreetmap.org/copyright */\nwindow.MM_REGIAO=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
    Path(__file__).with_name("regiao-dados.js").write_text(txt, "utf-8", newline="\n")
    print(f"regiao-dados.js: {len(txt.encode()) // 1024} KB, {len(ruas)} vias, {len(out['nomes'])} nomes")
    for k, c in out["caminhos"].items():
        print(k, c["m"], "m", [(t[0], t[1], {0: "", 1: "direita", -1: "esquerda"}[t[2]]) for t in c["trechos"]])


if __name__ == "__main__":
    main()
