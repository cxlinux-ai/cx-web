---
title: "How to Move Files in Linux (mv Command)"
description: "Move files and folders in Linux with mv: move several at once, avoid overwriting, move hidden files, handle large moves between drives, and fix common errors."
h1: "How to Move Files and Directories in Linux"
primary: "move files linux"
cluster: "Files & directories"
cxPrompt: "move all the PDFs into the archive folder"
related: "copy-files-linux, rename-file-linux, create-directory-linux, transfer-files-scp-rsync, symlinks-linux"
updated: 2026-12-24
---

Move a file into a directory with `mv`. Adding `-i` makes it ask before replacing anything:

```bash
mv -i report.pdf archive/
```

Move a whole directory the same way. No extra option is needed:

```bash
mv -i photos /srv/media/
```

Without `-i`, `mv` overwrites a file of the same name without asking, and there's no undo.

<!-- cx -->

## Common ways to move files

| Task | Command |
|---|---|
| Ask before overwriting | `mv -i file dir/` |
| Never overwrite | `mv -n file dir/` |
| Keep a numbered backup of what gets replaced | `mv --backup=numbered file dir/` |
| Replace only older files | `mv -u file dir/` |
| Show each move | `mv -v file dir/` |
| Move several items | `mv -i a.txt b.txt photos dir/` |
| Give the target directory first | `mv -i -t dir/ a.txt b.txt` |

End the target with a slash. If `archive` doesn't exist, `mv report.pdf archive` renames your file to `archive`, while `mv report.pdf archive/` stops with an error.

## Move many files at once

Preview the match with `ls`, using the same pattern:

```bash
ls -d -- *.pdf
```

Then move them:

```bash
mkdir -p archive
mv -iv -- *.pdf archive/
```

`--` marks the end of the options, so a file name that starts with a dash is safe.

To pick files by age or from subfolders, use `find`. Look at the list first:

```bash
find . -maxdepth 1 -type f -name '*.log' -mtime +30
```

Then add the move:

```bash
find . -maxdepth 1 -type f -name '*.log' -mtime +30 -exec mv -nv -t archive/ {} +
```

`-n` skips a file if one with that name is already in `archive`.

## Move everything, including hidden files

`*` doesn't match names that start with a dot. In bash, turn that on inside parentheses so the setting ends with the command. Preview the list first:

```bash
(shopt -s dotglob; ls -d -- old-site/*)
```

Then move everything:

```bash
(shopt -s dotglob; mv -iv -- old-site/* new-site/)
```

Check that nothing was left behind:

```bash
ls -A old-site
```

## Move files to another drive

Inside one filesystem, `mv` only changes the name, so it's instant at any size. Between drives, it copies everything and then deletes the original. For a large move, `rsync` is safer because you can stop it, continue later and check the result.

First stop any program that writes to the folder, and keep it stopped until you've removed the original. Then preview the copy. `-n` means that nothing is changed:

```bash
rsync -aHAXn --itemize-changes /home/alice/videos/ /mnt/backup/videos/
```

Lines with `+++++++++` are new files. A line such as `>f.st......` is a file that already exists in the target and would be replaced. Rename or move that one first if you want to keep it. Then copy:

```bash
rsync -aHAX --info=progress2 /home/alice/videos/ /mnt/backup/videos/
```

Compare the two sides by content. No output means that they match:

```bash
rsync -aHAXnc --itemize-changes /home/alice/videos/ /mnt/backup/videos/
```

`-H`, `-A` and `-X` keep hard links, access control lists and extended attributes. Use `sudo` if the files belong to other users. Drives formatted as exFAT or FAT32 can't store owners, permissions or links, so pack the folder into a [tar archive](/how-to/extract-tar-zip-linux) if you need to keep those.

Only when the comparison is empty, [remove the original directory](/how-to/remove-directory-linux). To move files to another computer, see [How to Transfer Files with scp and rsync](/how-to/transfer-files-scp-rsync).

## Common errors

**"mv: cannot stat 'report.pdf': No such file or directory".** The name or the current folder is wrong. Check with `pwd` and `ls`, and put quotes around names with spaces.

**"mv: cannot move 'photos' to a subdirectory of itself".** The target is inside the folder you're moving. This often happens with `mv * new-folder/`, where `*` also matches `new-folder`. The other files are still moved.

**"mv: cannot overwrite 'dir/photos': Directory not empty".** `mv` doesn't merge directories. Preview, copy and compare `photos/` and `dir/photos/` with the `rsync` steps above, then remove the original.

**"Permission denied".** You need write permission on both the source folder and the target folder. For system paths, use `sudo`.

## Frequently asked questions

### What is the difference between mv and cp?

`mv` leaves one copy, in the new place. `cp` leaves the original where it is and creates a second one. Read [How to Copy Files and Directories](/how-to/copy-files-linux) for `cp`.

### Does moving a file change its owner or permissions?

No. `mv` keeps the owner, permissions and modification time. When you move between drives as a normal user, the copy belongs to you, and special attributes can be lost if the target drive doesn't support them.

### Can I undo a move?

Only by moving the file back. A file that was overwritten is gone, so use `-i` or `-n`, and keep [backups](/how-to/linux-backups).
