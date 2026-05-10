# Feature Specification: Task History Report Download

**Feature Branch**: `008-history-report`
**Created**: 2026-05-09
**Status**: Draft
**Input**: User description: "o usuario deve ser capaz de baixar um relatorio de exatos 6 meses (mais recentes) do seu historico de tarefas, atraves de um botao na home com icone de historico"

## Clarifications

### Session 2026-05-09

- Q: Qual formato de arquivo para o relatório exportado? → A: CSV apenas — dados brutos, fácil de importar em planilhas.
- Q: Quais status de ocorrências incluir no relatório? → A: Apenas `completed` e `missed`; ocorrências passadas sem marcação são tratadas como missed.
- Q: Como distinguir tarefas pessoais de tarefas de grupo no CSV? → A: Coluna "Grupo" — vazio para tarefas pessoais, nome do grupo para tarefas de grupo.
- Q: Ordenação das linhas no CSV? → A: Data decrescente — ocorrência mais recente no topo.
- Q: Formato da coluna de data no CSV? → A: ISO 8601 (`YYYY-MM-DD`) — padrão internacional sem ambiguidade regional.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Download 6-Month Chore History Report (Priority: P1)

The user taps the history icon button on the home screen and receives a downloadable report covering exactly the last 6 calendar months of their completed and pending chore history.

**Why this priority**: This is the core deliverable of the feature. Without the download, the feature has no value.

**Independent Test**: Tap the history icon on the home screen, confirm a file is generated and saved/shared, and verify the report contains only data from the past 6 months.

**Acceptance Scenarios**:

1. **Given** the user is on the home screen, **When** they tap the history icon button, **Then** a report file covering exactly the last 6 months is generated and the device's share/save dialog opens.
2. **Given** the report has been generated, **When** the user opens it, **Then** it contains all their chores (completed and missed) from the last 6 months, grouped or ordered chronologically.
3. **Given** the user has no chore history in the last 6 months, **When** they tap the history icon, **Then** a meaningful message is shown indicating there is no data to export.

---

### User Story 2 - History Icon Visible on Home Screen (Priority: P2)

The history icon button is always visible on the home screen so the user can access the report at any time without navigating to a separate section.

**Why this priority**: Discoverability depends on the button being in a consistent, expected location on the home screen.

**Independent Test**: Open the app to the home screen and verify the history icon button is visible without any additional navigation.

**Acceptance Scenarios**:

1. **Given** the user opens the app, **When** the home screen loads, **Then** a history icon button is visible without scrolling.
2. **Given** the user is on any tab, **When** they navigate back to home, **Then** the history icon button is present and tappable.

---

### Edge Cases

- What happens when the user has data only for part of the 6-month window (e.g., joined 2 months ago)? → Report covers available data up to 6 months; months with no data are omitted or shown as empty.
- What happens when report generation takes a long time? → A loading indicator is shown while the report is being prepared.
- What happens if the device has no storage space or sharing fails? → A user-friendly error message is displayed.
- What happens on the exact boundary (today vs. 6 months ago)? → The period includes today and the same calendar day exactly 6 months prior (e.g., 2025-11-09 to 2026-05-09 inclusive).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The home screen MUST display a history icon button that is always visible without scrolling.
- **FR-002**: Tapping the history icon button MUST trigger the generation of a chore history report. Rows in the CSV MUST be ordered by date descending (most recent first).
- **FR-003**: The report MUST cover exactly 6 months of history ending on the current date (inclusive), with no configurable range.
- **FR-004**: The report MUST include all chore occurrences belonging to the authenticated user with status `completed` or `missed` within the 6-month window. Past occurrences with no recorded status are treated as `missed`.
- **FR-005**: The report MUST be exported as a CSV file and offered to the user via the device's native share/save dialog.
- **FR-006**: While the report is being generated, the system MUST display a loading indicator to prevent duplicate taps.
- **FR-007**: If the user has no chore history in the 6-month window, the system MUST display an informative message instead of generating an empty file.
- **FR-008**: The report MUST include both personal chores and group chores (for groups the user is a member of). The CSV MUST contain a "Group" column — empty for personal chores, populated with the group name for group chores.

### Key Entities

- **Chore**: A recurring household task with a name, schedule, and completion status per occurrence.
- **Chore Occurrence**: A single scheduled instance of a chore (date, status: `completed` or `missed`). Past occurrences with no recorded action are treated as `missed` in the report.
- **Report**: A generated CSV file summarising the user's chore occurrences within the 6-month window. Columns: Date (`YYYY-MM-DD`), Chore Name, Status (`completed` / `missed`), Group (empty for personal chores). Rows ordered by date descending.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can generate and receive the report file in under 10 seconds for a typical 6-month dataset.
- **SC-002**: 100% of report downloads contain data only within the defined 6-month window — no data outside that range appears.
- **SC-003**: The history icon button is reachable from the home screen in a single tap, with no additional navigation steps.
- **SC-004**: Users with no history in the period see a clear, actionable message instead of a blank or broken export.
- **SC-005**: The CSV file can be opened by standard spreadsheet apps on both iOS and Android (e.g., Google Sheets, Numbers, Excel).

## Assumptions

- The 6-month window is fixed and non-configurable by the user; it always ends on today's date.
- "6 months" means the same calendar day 6 months back (e.g., if today is 2026-05-09, the window starts 2025-11-09).
- The report format is CSV. PDF is out of scope.
- The feature uses the device's native share sheet to handle file delivery (save to files, share via apps, etc.) — no custom download UI is needed.
- Dates in the CSV use ISO 8601 format (`YYYY-MM-DD`) to ensure compatibility across regional spreadsheet settings.
- Chore history is already persisted in the backend; this feature only queries and formats existing data.
- The user must be authenticated to access the history report; unauthenticated access is out of scope.
- Group chores are included in the report if the user is a member of that group. They are identified by the "Group" column in the CSV.
