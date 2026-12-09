(function () {
  "use strict";

  const CLUB_LOGOS_BASE_PATH = "/images/clubs";

  const CLUB_LOGOS = {
    "abambres sc": {
      id: "001",
      name: "Abambres SC",
      file: "001-abambres-sc.png",
      status: "confirmed"
    },

    "ac alijoense": {
      id: "002",
      name: "AC Alijoense",
      file: "002-ac-alijoense.png",
      status: "confirmed"
    },

    "ad flaviense": {
      id: "003",
      name: "AD Flaviense",
      file: "003-ad-flaviense.png",
      status: "confirmed"
    },

    "adc constantim": {
      id: "004",
      name: "ADC Constantim",
      file: "004-adc-constantim.png",
      status: "confirmed"
    },

    "adce diogo cao": {
      id: "005",
      name: "ADCE Diogo Cão",
      file: "005-adce-diogo-cao.png",
      status: "confirmed"
    },

    "adc escola diogo cao": {
      id: "005",
      name: "ADCE Diogo Cão",
      file: "005-adce-diogo-cao.png",
      status: "pending"
    },

    "ade geracao de talentos": {
      id: "006",
      name: "ADE Geração de Talentos",
      file: "006-ade-geracao-talentos.png",
      status: "confirmed"
    },

    "ade geracao talentos": {
      id: "006",
      name: "ADE Geração de Talentos",
      file: "006-ade-geracao-talentos.png",
      status: "confirmed"
    },

    "afc sta. marta penaguiao": {
      id: "007",
      name: "AFC Santa Marta Penaguião",
      file: "007-afc-santa-marta-penaguiao.png",
      status: "confirmed"
    },

    "atei fc": {
      id: "008",
      name: "Atei FC",
      file: "008-atei-fc.png",
      status: "confirmed"
    },

    "aud conc. sabrosa": {
      id: "009",
      name: "AUDC Sabrosa",
      file: "009-audc-sabrosa.png",
      status: "confirmed"
    },

    "ccp alto douro": {
      id: "010",
      name: "CCP Alto Douro",
      file: "010-ccp-alto-douro.png",
      status: "confirmed"
    },

    "cd sanfinense": {
      id: "011",
      name: "CD Sanfinense",
      file: "011-cd-sanfinense.png",
      status: "confirmed"
    },

    "clube desportivo valpacinhos": {
      id: "012",
      name: "CD Valpacinhos",
      file: "012-os-valpacinhos.png",
      status: "confirmed"
    },
    "cdc montalegre": {
      id: "013",
      name: "CDC Montalegre",
      file: "013-cdc-montalegre.png",
      status: "confirmed"
    },

    "fc fontelas": {
      id: "014",
      name: "FC Fontelas",
      file: "014-fc-fontelas.png",
      status: "confirmed"
    },

    "fc lordelo": {
      id: "015",
      name: "FC Lordelo",
      file: "015-fc-lordelo.png",
      status: "confirmed"
    },

    "gd boticas": {
      id: "016",
      name: "GD Boticas",
      file: "016-gd-boticas.png",
      status: "confirmed"
    },

    "gd cerva": {
      id: "017",
      name: "GD Cerva",
      file: "017-gd-cerva.png",
      status: "confirmed"
    },

    "gd ribeira pena": {
      id: "019",
      name: "GD Ribeira de Pena",
      file: "019-gd-ribeira-pena.png",
      status: "confirmed"
    },

    "gd valpacos": {
      id: "020",
      name: "GD Valpaços",
      file: "020-gd-valpacos.png",
      status: "confirmed"
    },

    "gd vilar perdizes": {
      id: "021",
      name: "GD Vilar de Perdizes",
      file: "021-gd-vilar-perdizes.png",
      status: "confirmed"
    },

    "juv. pedras salgadas adrc": {
      id: "022",
      name: "Juventude de Pedras Salgadas ADRC",
      file: "022-juventude-pedras-salgadas.png",
      status: "confirmed"
    },

    "mondinense fc": {
      id: "023",
      name: "Mondinense FC",
      file: "023-mondinense-fc.png",
      status: "confirmed"
    },

    "sabroso sc": {
      id: "024",
      name: "Sabroso SC",
      file: "024-sabroso-sc.png",
      status: "confirmed"
    },
    "sc cumieira": {
      id: "025",
      name: "SC Cumieira",
      file: "025-sc-cumieira.png",
      status: "pending"
    },

    "sc mesao frio": {
      id: "026",
      name: "SC Mesão Frio",
      file: "026-sc-mesao-frio.png",
      status: "confirmed"
    },

    "sc regua": {
      id: "027",
      name: "SC Régua",
      file: "027-sc-regua.png",
      status: "confirmed"
    },

    "sc vila pouca aguiar": {
      id: "028",
      name: "SC Vila Pouca de Aguiar",
      file: "028-sc-vila-pouca-aguiar.png",
      status: "confirmed"
    },

    "sc vila pouca de aguiar, sad": {
  id: "028",
  name: "SC Vila Pouca de Aguiar",
  file: "028-sc-vila-pouca-aguiar.png",
  status: "confirmed"
},

    "sc vila real": {
      id: "029",
      name: "SC Vila Real",
      file: "029-sc-vila-real.png",
      status: "confirmed"
    },

    "sport clube de vila real - sduq, lda": {
      id: "029",
      name: "SC Vila Real",
      file: "029-sc-vila-real.png",
      status: "confirmed"
    },

    "sport vila real benfica": {
      id: "030",
      name: "Sport Vila Real e Benfica",
      file: "030-sport-vila-real-benfica.jpg",
status: "confirmed"

    },

    "vidago fc": {
      id: "031",
      name: "Vidago FC",
      file: "031-vidago-fc.png",
      status: "confirmed"
    },

    "acad. alves rocadas": {
      id: "032",
      name: "Académico Alves Roçadas",
      file: "032-academico-alves-rocadas.png",
      status: "confirmed"
    },

    "academia johnson januario": {
      id: "033",
      name: "Academia Johnson Januário",
      file: "033-academia-johnson-januario.png",
      status: "confirmed"
    },

    "acd santo estevao": {
      id: "034",
      name: "ACD Santo Estêvão",
      file: "034-acd-santo-estevao.png",
      status: "confirmed"
    },

    "adc lobos de aguiar": {
  id: "035",
  name: "Lobos de Aguiar",
  file: "035-lobos-de-aguiar.svg",
  status: "confirmed"
},

    "amigos abeira douro": {
      id: "036",
      name: "Amigos Abeira Douro",
      file: "036-amigos-abeira-douro.png",
      status: "confirmed"
    },
    "asm vila marim": {
      id: "037",
      name: "ASM Vila Marim",
      file: "037-asm-vila-marim.png",
      status: "confirmed"
    },

    "club de vila real": {
      id: "038",
      name: "Club Vila Real",
      file: "038-club-vila-real.png",
      status: "pending"
    },

    "casa povo vilarandelo": {
      id: "039",
      name: "Casa do Povo de Vilarandelo",
      file: "039-cp-vilarandelo.png",
      status: "confirmed"
    },

    "gdc salto": {
      id: "040",
      name: "GDC Salto",
      file: "040-gdc-salto.png",
      status: "confirmed"
    },

    "hc flaviense": {
      id: "041",
      name: "Hóquei Clube Flaviense",
      file: "041-hoquei-clube-flaviense.png",
      status: "confirmed"
    },

    "valpacos futsal clube": {
      id: "042",
      name: "Valpaços Futsal Clube",
      file: "042-valpacos-futsal-clube.png",
      status: "confirmed"
    },

    "ad lobrigos": {
      id: "043",
      name: "AD Lobrigos",
      file: "043-ad-lobrigos.png",
      status: "pending"
    },

    "acdr souto maior": {
      id: "044",
      name: "ACDR Souto Maior",
      file: "044-acdr-souto-maior.png",
      status: "pending"
    },

    "ahbv provezende": {
      id: "045",
      name: "AHBV Provezende",
      file: "045-ahbv-provezende.png",
      status: "pending"
    },

    "associacao vale d'ouro": {
      id: "046",
      name: "Associação Vale d'Ouro",
      file: "046-associacao-vale-douro.png",
      status: "confirmed"
    },

    "cd porto - vila real": {
      id: "047",
      name: "AD Azul e Branca - CD Porto",
      file: "047-ad-azul-branca-cd-porto.png",
      status: "pending"
    },

    "murca sc": {
      id: "048",
      name: "Clube de Montanha de Murça",
      file: "048-clube-montanha-murca.png",
      status: "pending"
    },

    "gd chaves": {
      id: "018",
      name: "GD Chaves",
      file: "018-gd-chaves.png",
      status: "confirmed"
    }
  };

  function normalizeClubName(value) {
  return String(value || "")
    .trim()
    .replace(/\s+"[ABC]"\s*$/i, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-PT");
}

  function getClubLogo(clubName) {
    const key = normalizeClubName(clubName);
    const club = CLUB_LOGOS[key];

    if (!club || club.status !== "confirmed") {
      return null;
    }

    return {
      ...club,
      src: `${CLUB_LOGOS_BASE_PATH}/${club.file}`
    };
  }

  window.AFVRClubLogos = {
  get: getClubLogo,
  normalize: normalizeClubName,
  has: clubName => {
    const key = normalizeClubName(clubName);
    return Boolean(CLUB_LOGOS[key]);
  }
};

})();