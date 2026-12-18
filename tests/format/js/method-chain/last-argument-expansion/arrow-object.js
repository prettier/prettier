x = items.filterByLabel(id).map((row) => ({ id: row.id, public_name: row.public_name, state: row.state }));
