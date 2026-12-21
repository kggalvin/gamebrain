# Character Lab · Reader preferences

Ask each reader which actor listened and gave them a reason to continue. Have them vote before opening the comparison details. **Both** means either take would work. **Neither** means they would pass on both. Readers may skip a pair.

1. Start with a private synthetic [lab trial](agent-lab.md) that saved replies. Use the same JSONL and fixture version that produced the reading room. Keep dialogue, HTML and downloads outside Git.
2. Let each reader use a fresh browser profile so earlier votes stay hidden. Click **Download choices** once at the end. Keep one final export per reader.
3. From the repository root, run the offline report with one or more exports. This example assumes the files are in an existing private folder.

```sh
folder="$HOME/rehearsal"
node scripts/taste-report.mjs "$folder/reader-a.json" "$folder/reader-b.json" \
  < "$folder/trial.jsonl" > "$folder/preferences.md"
```

The first table counts votes by factor. **Changed share** divides votes for the changed direction by votes for either setting alone. Both and Neither stay separate. The second table gives each pair one result, so a popular scene cannot dominate by attracting more readers. Check for splits, unread pairs and missing takes before interpreting a lead.

The report matches opaque pair IDs, requires six delivered lines and permits failed critic ratings. It stops on unrelated IDs, factor mismatches, duplicate files or repeated entries within a ballot. Identical votes in separate files are flagged and counted. Anonymous exports cannot distinguish a copied download from genuine agreement.

Use a preference as a reason to try the direction with another character. Frequent Neither votes are a reason to rewrite both takes. This command makes no model calls, changes no game settings and prints no dialogue or reader notes.
