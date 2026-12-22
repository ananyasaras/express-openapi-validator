import Ajv from 'ajv';
import { OpenAPIV3 } from '../../framework/types';

type Components = Required<OpenAPIV3.ComponentsObject>;
type Param = OpenAPIV3.ParameterObject;

export function dereferenceParameter(
  apiDocs: OpenAPIV3.DocumentV3 | OpenAPIV3.DocumentV3_1,
  parameter: OpenAPIV3.ReferenceObject | OpenAPIV3.ParameterObject,
): OpenAPIV3.ParameterObject {
  // TODO this should recurse or use ajv.getSchema - if implemented as such, may want to cache the result
  // as it is called by query.paraer and req.parameter mutator
  if (is$Ref(parameter)) {
    const p = <OpenAPIV3.ReferenceObject>parameter;
    const id = p.$ref.replace(/^.+\//i, '');
    return (apiDocs.components as Components).parameters[id] as Param;
  } else {
    return <OpenAPIV3.ParameterObject>parameter;
  }
}

export function normalizeParameter(
  ajv: Ajv,
  parameter: OpenAPIV3.ParameterObject,
): {
  name: string;
  schema: OpenAPIV3.SchemaObject;
} {
  let schema;
  if (is$Ref(parameter)) {
    schema = dereferenceSchema(ajv, parameter['$ref']);
  } else if ((parameter?.schema as OpenAPIV3.ReferenceObject)?.['$ref']) {
    schema = dereferenceSchema(
      ajv,
      (parameter.schema as OpenAPIV3.ReferenceObject)['$ref'],
    );
  } else {
    schema = parameter.schema;
  }
  if (!schema && parameter.content) {
    const contentType = Object.keys(parameter.content)[0];
    schema = parameter.content?.[contentType]?.schema;
  }
  if (!schema) {
    schema = parameter;
  }

  applyParameterStyle(parameter);
  applyParameterExplode(parameter);

  const name =
    parameter.in === 'header' ? parameter.name.toLowerCase() : parameter.name;

  return { name, schema } as { name: string; schema: OpenAPIV3.SchemaObject };
}

function applyParameterStyle(param: OpenAPIV3.ParameterObject) {
  if (!param.style) {
    if (param.in === 'path') {
      param.style = 'simple';
    } else if (param.in === 'query') {
      param.style = 'form';
    } else if (param.style === 'header') {
      param.style = 'simple';
    } else if (param.style === 'cookie') {
      param.style = 'form';
    }
  }
}

function applyParameterExplode(param: OpenAPIV3.ParameterObject) {
  if (param.explode == null) {
    if (param.in === 'path') {
      param.explode = false;
    } else if (param.in === 'query') {
      param.explode = true;
    } else if (param.style === 'header') {
      param.explode = false;
    } else if (param.style === 'cookie') {
      param.explode = true;
    }
  }
}

export function dereferenceSchema(ajv: Ajv, ref: string) {
  // TODO cache schemas - so that we don't recurse every time
  const derefSchema = ajv.getSchema(ref);
  if ((derefSchema as typeof derefSchema & { $ref?: string })?.['$ref']) {
    return dereferenceSchema(ajv, '');
  }
  return derefSchema?.schema;
}

function is$Ref(
  parameter: OpenAPIV3.ParameterObject | OpenAPIV3.ReferenceObject,
): parameter is OpenAPIV3.ReferenceObject {
  return parameter.hasOwnProperty('$ref');
}
