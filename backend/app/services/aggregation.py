"""Kunlik yozuv hisob-kitoblari: formula faqat shu yerda."""

from decimal import Decimal


def to_decimal(value) -> Decimal:
    """``None`` | int | float | str | Decimal qiymatini Decimal'ga o'tkazadi."""
    if value is None:
        return Decimal("0")
    if isinstance(value, Decimal):
        return value
    return Decimal(str(value))


def compute_closing_balance(opening, received_azs, transfer_in, transfer_out, consumption) -> Decimal:
    """Yakuniy qoldiqni faqat server hisoblaydi."""
    return (
        to_decimal(opening)
        + to_decimal(received_azs)
        + to_decimal(transfer_in)
        - to_decimal(transfer_out)
        - to_decimal(consumption)
    )
