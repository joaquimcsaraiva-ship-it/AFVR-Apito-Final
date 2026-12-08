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
      status: "pending"
    },
"adc escola diogo cao": {
  id: "005",
  name: "ADCE Diogo Cão",
  file: "005-adce-diogo-cao.png",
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
    normalize: normalizeClubName
  };
})();
