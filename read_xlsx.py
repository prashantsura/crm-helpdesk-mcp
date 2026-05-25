import openpyxl

wb = openpyxl.load_workbook(r'C:\Users\Prashant\Documents\Geyser Data\Support Tickets\Incidents\GEYSER-CRM-JIRA Cross reference.xlsx')
ws = wb.active

with open('spreadsheet_output.txt', 'w', encoding='utf-8') as f:
    headers = [cell.value for cell in ws[1]]
    f.write(f"Sheet: {ws.title}, Rows: {ws.max_row}, Cols: {ws.max_column}\n")
    f.write(f"HEADERS: {headers}\n\n")

    for row_idx, row in enumerate(ws.iter_rows(min_row=1, values_only=True), start=1):
        row_data = list(row)
        if all(v is None for v in row_data):
            continue
        f.write(f"=== ROW {row_idx} ===\n")
        for col_idx, val in enumerate(row_data):
            if val is not None:
                header = headers[col_idx] if col_idx < len(headers) and headers[col_idx] else f"Col{col_idx+1}"
                f.write(f"  [{header}]: {val}\n")
        f.write("\n")

print("Done - wrote to spreadsheet_output.txt")
