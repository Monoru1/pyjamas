begin;

set local lock_timeout = '5s';
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.christmas_2026_price_grid_backup (
  source_table text not null,
  source_key text not null,
  original jsonb not null,
  primary key (source_table, source_key)
);
revoke all on private.christmas_2026_price_grid_backup from public, anon, authenticated;

do $$
declare
  target_slugs constant text[] := array[
    'noel-carreaux-rouges', 'noel-carreaux-bleus', 'noel-bebe-carreaux-rouges'
  ];
begin
  perform p.id from public.products p where p.slug = any(target_slugs) order by p.id for update;
  if (select count(*) from public.products where slug = any(target_slugs)
        and currency_code = 'XOF' and is_active and deleted_at is null) <> 3 then
    raise exception 'Expected three active Christmas catalogue products in XOF';
  end if;
  perform v.id from public.product_variants v join public.products p on p.id = v.product_id
    where p.slug = any(target_slugs) order by v.id for update of v;
  perform 1 from public.christmas_event_config where event_key = 'noel-2026' for update;

  if exists (
    select 1 from public.products p
    cross join unnest(array['S','M','L','XL','XXL','3XL']) s(size)
    where p.slug in ('noel-carreaux-rouges', 'noel-carreaux-bleus')
      and not exists (
        select 1 from public.product_variants v
        where v.product_id = p.id and v.size_label = s.size and v.audience = 'mixte'
          and v.sku = case p.slug when 'noel-carreaux-rouges' then 'LMP-N-CARREAUX-ROUGES-' else 'LMP-N-CARREAUX-BLEUS-' end || s.size
          and v.is_active
      )
  ) or (
    select count(*) from public.product_variants v join public.products p on p.id = v.product_id
    where p.slug = 'noel-bebe-carreaux-rouges' and v.audience = 'bebe'
      and v.size_label in ('3-6 mois','6-9 mois','9-12 mois','12-18 mois','18-24 mois')
  ) <> 5 then
    raise exception 'Existing Christmas variants differ from the verified catalogue';
  end if;

  -- Save the pre-migration state once, including the stock for later comparison.
  if not exists (select 1 from private.christmas_2026_price_grid_backup) then
    insert into private.christmas_2026_price_grid_backup (source_table, source_key, original)
      select 'products', p.id::text, to_jsonb(p) from public.products p where p.slug = any(target_slugs)
      union all
      select 'product_variants', v.id::text, to_jsonb(v) from public.product_variants v
        join public.products p on p.id = v.product_id where p.slug = any(target_slugs)
      union all
      select 'christmas_event_config', c.event_key, to_jsonb(c)
        from public.christmas_event_config c where c.event_key = 'noel-2026';
  end if;

  update public.products p
    set name_fr = 'Carrelé vert', name_en = 'Green plaid',
        description_fr = replace(replace(replace(p.description_fr, 'carreaux bleus', 'carreaux verts'), 'Carreaux bleus', 'Carreaux verts'), 'bleu nuit', 'vert'),
        description_en = replace(replace(p.description_en, 'blue plaid', 'green plaid'), 'Blue plaid', 'Green plaid'),
        base_price = 8000, compare_at_price = null
    where p.slug = 'noel-carreaux-bleus'
      and (p.name_fr, p.name_en, p.base_price, p.compare_at_price) is distinct from ('Carrelé vert', 'Green plaid', 8000, null::numeric);
  update public.products
    set base_price = case when slug = 'noel-carreaux-rouges' then 10000 else 8000 end, compare_at_price = null
    where slug in ('noel-carreaux-rouges', 'noel-bebe-carreaux-rouges')
      and (base_price, compare_at_price) is distinct from (case when slug = 'noel-carreaux-rouges' then 10000 else 8000 end, null::numeric);

  update public.product_variants v
    set price = 20000, compare_at_price = null,
        color_name_fr = case p.slug when 'noel-carreaux-bleus' then 'Carrelé vert' else v.color_name_fr end,
        color_name_en = case p.slug when 'noel-carreaux-bleus' then 'Green plaid' else v.color_name_en end,
        color_hex = case p.slug when 'noel-carreaux-bleus' then '#0F3B2E' else v.color_hex end
    from public.products p
    where v.product_id = p.id and p.slug in ('noel-carreaux-rouges','noel-carreaux-bleus')
      and v.audience = 'mixte' and v.size_label in ('S','M','L','XL','XXL','3XL')
      and (v.price <> 20000 or v.compare_at_price is not null or
        (p.slug = 'noel-carreaux-bleus' and (v.color_name_fr, v.color_name_en, v.color_hex)
          is distinct from ('Carrelé vert', 'Green plaid', '#0F3B2E')));

  update public.product_variants v
    set price = 8000, compare_at_price = null, is_active = true
    from public.products p where v.product_id = p.id and p.slug = 'noel-bebe-carreaux-rouges'
      and v.audience = 'bebe' and v.size_label in ('3-6 mois','6-9 mois','9-12 mois')
      and (v.price <> 8000 or v.compare_at_price is not null or not v.is_active);
  update public.product_variants v set is_active = false
    from public.products p where v.product_id = p.id and p.slug = 'noel-bebe-carreaux-rouges'
      and v.audience = 'bebe' and v.size_label in ('12-18 mois','18-24 mois') and v.is_active;

  with new_sizes(slug, suffix, size_label, audience, price) as (
    select s.slug, a.suffix, a.size_label, 'enfant', a.price
    from (values ('noel-carreaux-rouges'), ('noel-carreaux-bleus')) s(slug)
    cross join (values ('02-05A', '2-5 ans', 10000), ('06-10A', '6-10 ans', 12000),
      ('12-14A', '12-14 ans', 15000)) a(suffix, size_label, price)
    union all select 'noel-carreaux-bleus', '03-12M', '3-12 mois', 'bebe', 8000
  )
  insert into public.product_variants as v
    (product_id, sku, color_name_fr, color_name_en, color_hex, size_label, audience, price, stock_quantity, is_active)
  select p.id, case n.slug when 'noel-carreaux-rouges' then 'LMP-N-CARREAUX-ROUGES-' else 'LMP-N-CARREAUX-BLEUS-' end || n.suffix,
    existing.color_name_fr, existing.color_name_en, existing.color_hex, n.size_label, n.audience, n.price, 0, true
  from new_sizes n join public.products p using (slug)
    join public.product_variants existing on existing.product_id = p.id and existing.size_label = 'S' and existing.audience = 'mixte'
      and existing.sku = case n.slug when 'noel-carreaux-rouges' then 'LMP-N-CARREAUX-ROUGES-S' else 'LMP-N-CARREAUX-BLEUS-S' end
  on conflict (sku) do update set price = excluded.price, compare_at_price = null, is_active = true
    where v.product_id = excluded.product_id and v.size_label = excluded.size_label and v.audience = excluded.audience
      and (v.price, v.compare_at_price, v.is_active) is distinct from (excluded.price, null::numeric, true);

  if (select count(*) from public.product_variants v join public.products p on p.id = v.product_id
      where p.slug in ('noel-carreaux-rouges','noel-carreaux-bleus') and v.is_active and v.compare_at_price is null
        and v.sku = case p.slug when 'noel-carreaux-rouges' then 'LMP-N-CARREAUX-ROUGES-' else 'LMP-N-CARREAUX-BLEUS-' end ||
          case v.size_label when '2-5 ans' then '02-05A' when '6-10 ans' then '06-10A' when '12-14 ans' then '12-14A' else '03-12M' end
        and case v.audience
          when 'enfant' then (v.size_label, v.price) in (('2-5 ans',10000),('6-10 ans',12000),('12-14 ans',15000))
          when 'bebe' then p.slug = 'noel-carreaux-bleus' and v.size_label = '3-12 mois' and v.price = 8000
          else false end) <> 7 then
    raise exception 'New variants do not match the official Christmas grid';
  end if;

  update public.christmas_event_config
    set requests_open = false, updated_at = now()
    where event_key = 'noel-2026' and requests_open;
end $$;

commit;
