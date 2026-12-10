import {
  getStandingsAuditData
} from "../repositories/standings-audit.repository";

import {
  buildStandingsAudit,
  type StandingsAuditSummaryRow
} from "../services/standings-audit.service";

export type AuditRow =
  StandingsAuditSummaryRow;

export interface StandingsAuditResult {
  rows: AuditRow[];
  divergentCompetitions: AuditRow[];
}

export async function auditStandings():
Promise<StandingsAuditResult> {
  const data =
    await getStandingsAuditData();

  const rows =
    buildStandingsAudit(
      data.competitions,
      data.matches,
      data.storedStandings
    );

  const divergentCompetitions =
    rows.filter(
      row =>
        row.status === "DIVERGENCIAS"
    );

  return {
    rows,
    divergentCompetitions
  };
}
function printAudit(rows: AuditRow[]): void {
  console.table(
    rows.map(row => ({
      id: row.competition_id,
      competicao: row.competition_name,
      jogos: row.played_matches,
      seriesJogos: row.match_groups,
      calculadas: row.calculated_rows,
      gravadas: row.stored_rows,
      seriesClassificacao:
        row.standings_groups,
      divergencias: row.divergent_rows,
      estado: row.status
    }))
  );
}

async function main(): Promise<void> {
  const audit = await auditStandings();

  printAudit(audit.rows);

  if (
    audit.divergentCompetitions.length > 0
  ) {
    console.error(
      "Auditoria encontrou divergencias em " +
      `${audit.divergentCompetitions.length} ` +
      "competicao(oes)."
    );

    process.exitCode = 1;
    return;
  }

  console.log(
    `Auditoria concluida: ${audit.rows.length} liga(s), ` +
    "sem divergencias."
  );
}

if (require.main === module) {
  void main()
    .catch(error => {
      console.error(
        "Falha na auditoria de classificacoes:",
        error
      );

      process.exitCode = 1;
    })
    .finally(async () => {
      const pool =
        (await import("../config/database"))
          .default;

      await pool.end();
    });
}