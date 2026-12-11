begin;

set local lock_timeout = '5s';

do $$
begin
  if not exists (select 1 from private.christmas_2026_price_grid_backup where source_table = 'products') then
    raise exception 'Christmas catalogue backup is missing';
  end if;

  perform p.id from public.products p join private.christmas_2026_price_grid_backup b
    on b.source_table = 'products' and b.source_key = p.id::text order by p.id for update of p;
  perform v.id from public.product_variants v join private.christmas_2026_price_grid_backup b
    on b.source_table = 'products' and b.source_key = v.product_id::text order by v.id for update of v;

  -- Archive the new sizes. Keep their stock, identifiers and any order references.
  update public.product_variants v set is_active = false
  from public.products p
  where v.product_id = p.id
    and ((p.slug = 'noel-carreaux-rouges' and v.sku in ('LMP-N-CARREAUX-ROUGES-02-05A','LMP-N-CARREAUX-ROUGES-06-10A','LMP-N-CARREAUX-ROUGES-12-14A'))
      or (p.slug = 'noel-carreaux-bleus' and v.sku in ('LMP-N-CARREAUX-BLEUS-02-05A','LMP-N-CARREAUX-BLEUS-06-10A','LMP-N-CARREAUX-BLEUS-12-14A','LMP-N-CARREAUX-BLEUS-03-12M')))
    and not exists (select 1 from private.christmas_2026_price_grid_backup b where b.source_table = 'product_variants' and b.source_key = v.id::text)
    and v.is_active;

  update public.product_variants v
    set price = old.price, compare_at_price = old.compare_at_price, is_active = old.is_active,
        color_name_fr = old.color_name_fr, color_name_en = old.color_name_en, color_hex = old.color_hex
    from private.christmas_2026_price_grid_backup b
    cross join lateral jsonb_populate_record(null::public.product_variants, b.original) old
    where b.source_table = 'product_variants' and v.id = old.id
      and (v.price, v.compare_at_price, v.is_active, v.color_name_fr, v.color_name_en, v.color_hex)
        is distinct from (old.price, old.compare_at_price, old.is_active, old.color_name_fr, old.color_name_en, old.color_hex);

  update public.products p
    set name_fr = old.name_fr, name_en = old.name_en, base_price = old.base_price,
        compare_at_price = old.compare_at_price, description_fr = old.description_fr, description_en = old.description_en
    from private.christmas_2026_price_grid_backup b
    cross join lateral jsonb_populate_record(null::public.products, b.original) old
    where b.source_table = 'products' and p.id = old.id
      and (p.name_fr, p.name_en, p.base_price, p.compare_at_price, p.description_fr, p.description_en)
        is distinct from (old.name_fr, old.name_en, old.base_price, old.compare_at_price, old.description_fr, old.description_en);

  update public.christmas_event_config c
    set requests_open = (b.original->>'requests_open')::boolean, updated_at = now()
    from private.christmas_2026_price_grid_backup b
    where b.source_table = 'christmas_event_config' and c.event_key = b.source_key
      and c.requests_open is distinct from (b.original->>'requests_open')::boolean;
end $$;

commit;
