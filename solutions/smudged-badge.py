def could_be_badge(scan):
    left, right = 0, len(scan) - 1
    while left < right and scan[left] == scan[right]:
        left += 1
        right -= 1
    without_left = scan[left + 1 : right + 1]
    without_right = scan[left:right]
    return without_left == without_left[::-1] or without_right == without_right[::-1]
