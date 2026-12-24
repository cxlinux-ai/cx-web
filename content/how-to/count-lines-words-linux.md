---
title: "Count Lines and Words in a File in Linux (wc)"
description: "Count lines, words and characters in Linux with wc, count matching lines with grep -c, total the lines across a project, and count the files in a directory."
h1: "How to Count Lines and Words in a File in Linux"
primary: "linux count lines in file"
cluster: "Search & text"
cxPrompt: "how many lines are in access.log"
related: "grep-search-text-linux, view-file-linux, find-files-linux, linux-logs-journalctl"
updated: 2026-12-24
---

Count the lines in a file with `wc -l`, or the words with `wc -w`:

```bash
wc -l access.log
wc -w essay.txt
```

To get only the number, without the file name, send the file in with `<`:

```bash
wc -l < access.log
```

<!-- cx -->

## wc options

| Command | Counts |
|---|---|
| `wc file` | Lines, words and bytes, in that order |
| `wc -l file` | Lines |
| `wc -w file` | Words |
| `wc -m file` | Characters |
| `wc -c file` | Bytes |
| `wc -L file` | Length of the longest line |

`-m` and `-c` differ when the text has accents or emoji, because one character can take several bytes.

## Count lines that match something

`grep -c` counts matching lines, so you don't need `wc`:

```bash
grep -c 'ERROR' app.log
```

Variations that come up often:

| Count | Command |
|---|---|
| Matching lines, ignoring case | `grep -ci 'error' app.log` |
| Lines that don't match | `grep -vc 'DEBUG' app.log` |
| Lines that aren't blank | `grep -c '[^[:space:]]' notes.txt` |
| Every occurrence, even several per line | `grep -o 'error' app.log \| wc -l` |

`grep -c` counts lines, not occurrences. A line that has `error` twice counts once, which is why the last row uses `-o`.

## Count lines in several files

Give `wc` more than one file and it adds a total:

```bash
wc -l *.csv
```

For a whole project, including subfolders, join the files and count once:

```bash
find . -type f -name '*.py' -not -path './.venv/*' -exec cat {} + | wc -l
```

To see which files are the longest:

```bash
find . -type f -name '*.py' -not -path './.venv/*' -exec wc -l {} + | sort -rn | head
```

With thousands of files, `find` runs `wc` more than once, so you can see several `total` lines. The first command always gives one correct number.

## Count command output

`wc -l` counts whatever you send it. For example, count the installed packages:

```bash
dpkg-query -W -f '${db:Status-Status}\n' | grep -x installed | wc -l
```

The `grep` leaves out removed packages that still have configuration files.

Count today's error messages in the system journal:

```bash
sudo journalctl -p err --since today -q --no-pager -o json | wc -l
```

`-o json` prints one line per message, so a message that spans several lines counts once.

## Count files in a directory

Count the files directly inside the current directory, including hidden ones:

```bash
find . -maxdepth 1 -type f -printf '.' | wc -c
```

This prints one dot per file and counts the dots, so unusual file names can't throw off the number. Remove `-maxdepth 1` to include every subfolder, or use `-mindepth 1 -type d` instead of `-type f` to count directories. Without `-mindepth 1`, `find` also counts the directory you start in.

## Find the most common lines or words

Count how often each line appears, most frequent first:

```bash
sort access.log | uniq -c | sort -rn | head
```

For example, list the busiest client addresses in a web server log, where the address is the first column:

```bash
awk '{print $1}' access.log | sort | uniq -c | sort -rn | head
```

## Common problems

**The count is one lower than expected.** `wc -l` counts line endings. If the last line has none, it isn't counted. `grep -c '' file` counts that line too.

**The number includes the file name in a script.** Use `lines=$(wc -l < file)`.

**"wc: folder: Is a directory".** `wc` reads files only. Use one of the `find` commands above.

**A compressed log gives a strange number.** Unpack it on the way through: `zcat access.log.2.gz | wc -l`.

## Frequently asked questions

### How do I count lines without opening the file?

`wc -l file` does that. It reads the file as a stream, so even files of many gigabytes work without filling the memory.

### How do I count the words in a PDF or Word document?

Turn it into text first. After `sudo apt install poppler-utils`, run `pdftotext report.pdf - | wc -w`. For Word files, install `pandoc` and run `pandoc -t plain report.docx | wc -w`.

### How do I count unique lines?

Use `sort -u file | wc -l`. The sort is needed for `uniq` as well, because it only compares neighboring lines.
